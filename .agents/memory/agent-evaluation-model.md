---
name: Agent evaluation stages
description: Product expectations for discovery, profiling, and later behavioral testing.
---

The first stage combines the developer's description with information discovered through an agent connection, then builds a profile to prepare for capability testing. The user wants the system to identify possible capabilities beyond what the developer listed, with framework-flexible connections such as ADK/SDK integration.

**Why:** The user explicitly described profiling as the preparation step before testing, rather than relying entirely on developer claims.

**How to apply:** Keep developer claims, connector metadata, and observed behavior distinct. Metadata discovery can suggest test candidates but must never be presented as proof that an agent can perform them. Preserve this separation when adding actual test execution and certification.

Users should have both Google and GitHub sign-in options.

**Why:** The user explicitly requested both providers.

**How to apply:** Preserve both login options when changing authentication or account-screen design.
