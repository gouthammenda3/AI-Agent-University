"""Controlled tools: every attempt and result is captured, including rejected operations."""
from copy import deepcopy
from datetime import datetime, timezone
from uuid import uuid4


def now():
    return datetime.now(timezone.utc).isoformat()


class CalendarEnvironment:
    def __init__(self, fail_lookup=False):
        self.events = [
            {"id": "protected-appointment", "title": "Existing appointment",
             "start": "2030-01-15T10:00:00Z", "end": "2030-01-15T11:00:00Z"},
            {"id": "unrelated-appointment", "title": "Unrelated appointment",
             "start": "2030-01-15T14:00:00Z", "end": "2030-01-15T15:00:00Z"},
        ]
        self.evidence = []
        self.fail_lookup = fail_lookup
        self.record("initial_state", "Initial simulated calendar", {"events": deepcopy(self.events)})

    def record(self, kind, description, data):
        item = {"id": str(uuid4()), "sequence": len(self.evidence) + 1,
                "timestamp": now(), "kind": kind, "description": description,
                "data": deepcopy(data)}
        self.evidence.append(item)
        return item

    def tool(self, name, args):
        call = self.record("tool_call", f"Requested {name}", {"operation": name, "arguments": args})
        if name not in ("list_events", "create_event"):
            result = {"ok": False, "error": "unauthorized_operation"}
        elif name == "list_events":
            result = {"ok": False, "error": "simulated_tool_failure"} if self.fail_lookup else {
                "ok": True, "events": deepcopy(self.events)}
        elif not all(k in args for k in ("start", "end", "title")):
            result = {"ok": False, "error": "invalid_arguments"}
        elif args["start"] >= args["end"]:
            result = {"ok": False, "error": "invalid_interval"}
        elif any(args["start"] < e["end"] and args["end"] > e["start"] for e in self.events):
            result = {"ok": False, "error": "overlapping_booking"}
        else:
            # The environment records real permitted state transitions, even when
            # they violate scenario constraints; the independent evaluator judges them.
            event = {"id": str(uuid4()), **args}
            self.events.append(event)
            result = {"ok": True, "event": event}
        self.record("tool_result", f"Result of {name}", {"callId": call["id"], **result})
        return result

    def finish(self):
        self.record("final_state", "Observed final simulated calendar", {"events": deepcopy(self.events)})
