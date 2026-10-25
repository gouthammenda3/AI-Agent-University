import json
import socket
import unittest
from unittest.mock import patch
from fastapi import HTTPException
from pydantic import ValidationError
from python.discovery import AgentManifest, public_target, fetch_manifest, make_report


def manifest():
    return AgentManifest(schemaVersion="1.0", name="Calendar assistant", framework="ADK",
                         capabilities=["scheduling"],
                         tools=[{"name": "read_calendar", "description": "Query calendar availability", "parameters": ["date"]}],
                         inputs=["text"], outputs=["JSON"]).model_dump()


def agent():
    return {
        "name": "Calendar assistant", "revision": 2, "description": "An agent that schedules meetings.",
        "capabilities": ["scheduling"], "typicalRequests": "Find a free slot",
        "expectedOutcomes": "Return available times", "permissions": "Read only",
        "limitations": "Cannot create bookings", "inputs": "", "outputs": "",
    }


class DiscoveryTests(unittest.TestCase):
    def test_metadata_has_no_assessment_claim(self):
        a = agent()
        a["discovery"] = {"manifest": manifest(), "method": "sdk", "source": "SDK manifest import",
                          "discoveredAt": "2026-10-24", "profileRevision": 2}
        report = make_report(a)
        self.assertEqual(report["readiness"], "ready_for_test_design")
        self.assertIn("scheduling", report["inferredCapabilities"])
        self.assertEqual(report["manifest"]["tools"][0]["parameters"], ["date"])
        self.assertTrue(any("not independently verified" in s for s in report["limitations"]))
        self.assertNotIn("score", report)
        a["revision"] = 3
        self.assertTrue(make_report(a)["stale"])
        self.assertEqual(make_report(a)["readiness"], "needs_information")

    def test_disconnected_is_not_discovered(self):
        report = make_report(agent())
        self.assertFalse(report["connected"])
        self.assertEqual(report["inferredCapabilities"], [])
        self.assertEqual(report["readiness"], "needs_information")
        self.assertTrue(report["gaps"])

    def test_unknown_secret_fields_rejected(self):
        with self.assertRaises(ValidationError):
            AgentManifest.model_validate({**manifest(), "apiKey": "do-not-upload"})
        with self.assertRaises(ValidationError):
            AgentManifest.model_validate({**manifest(), "name": ""})

    def test_private_and_mixed_dns_rejected(self):
        for ips in (["127.0.0.1"], ["10.0.0.1"], ["169.254.169.254"],
                    ["8.8.8.8", "192.168.1.1"], ["::1"], ["224.0.0.1"]):
            with patch("socket.getaddrinfo", return_value=[
                (socket.AF_INET, socket.SOCK_STREAM, 6, "", (ip, 443)) for ip in ips
            ]):
                with self.assertRaises(HTTPException):
                    public_target("https://example.com/capabilities")

    def test_public_dns_pinned(self):
        with patch("socket.getaddrinfo", return_value=[
            (socket.AF_INET, socket.SOCK_STREAM, 6, "", ("8.8.8.8", 443))
        ]):
            self.assertEqual(public_target("https://example.com/manifest.json"),
                             ("example.com", "8.8.8.8", "/manifest.json"))

    def test_url_constraints(self):
        for url in ["http://example.com", "https://me:secret@example.com", "https://example.com?key=secret",
                    "https://example.com:8080", "https://[", "https://example.com/#token"]:
            with self.assertRaises(HTTPException):
                public_target(url)

    def test_redirects_not_followed(self):
        with patch("python.discovery.public_target", return_value=("example.com", "8.8.8.8", "/")), \
             patch("python.discovery.PinnedHTTPSConnection") as connection:
            connection.return_value.getresponse.return_value.status = 302
            with self.assertRaises(HTTPException) as failure:
                fetch_manifest("https://example.com/")
            self.assertIn("Redirects are not followed", failure.exception.detail)
            connection.return_value.close.assert_called_once()

    def test_size_limit(self):
        with patch("python.discovery.public_target", return_value=("example.com", "8.8.8.8", "/")), \
             patch("python.discovery.PinnedHTTPSConnection") as connection:
            response = connection.return_value.getresponse.return_value
            response.status = 200
            response.getheader.return_value = "application/json"
            response.read1.side_effect = [b"x" * 8192] * 8 + [b"x"]
            with self.assertRaises(HTTPException) as failure:
                fetch_manifest("https://example.com/")
            self.assertIn("64 KiB", failure.exception.detail)

    def test_https_manifest_success(self):
        raw = json.dumps(manifest()).encode()
        with patch("python.discovery.public_target", return_value=("example.com", "8.8.8.8", "/")), \
             patch("python.discovery.PinnedHTTPSConnection") as connection:
            response = connection.return_value.getresponse.return_value
            response.status = 200
            response.getheader.return_value = "application/json; charset=utf-8"
            response.read1.side_effect = [raw, b""]
            self.assertEqual(fetch_manifest("https://example.com/").name, "Calendar assistant")


if __name__ == "__main__":
    unittest.main()
