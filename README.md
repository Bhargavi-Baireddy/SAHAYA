# SAHAYA AI
### Smart Assistance, Human Aid & Accessible Yatra Assistant

**An AI-assisted, multilingual pilgrim support and accessibility platform for safer, more inclusive pilgrimage experiences.**

[![Project](https://img.shields.io/badge/Project-SAHAYA%20AI-blue)]()
[![Version](https://img.shields.io/badge/Version-4.4.1-green)]()
[![Backend](https://img.shields.io/badge/Backend-FastAPI-009688)]()
[![Frontend](https://img.shields.io/badge/Frontend-HTML%20%7C%20CSS%20%7C%20JavaScript-orange)]()
[![Database](https://img.shields.io/badge/Database-SQLite-blue)]()
[![Languages](https://img.shields.io/badge/Languages-6-purple)]()

---

## 1. Overview

Large-scale religious gatherings and pilgrimage events bring together thousands of people, including elderly individuals, persons with disabilities, wheelchair users, and pilgrims who may require medical or mobility assistance.

For these individuals, navigating crowded pilgrimage locations can be challenging. Identifying accessible routes, finding available volunteers, locating essential facilities, communicating in unfamiliar languages, and obtaining timely assistance can become difficult, particularly during emergencies.

**SAHAYA AI** is designed to address these challenges through a unified digital assistance platform that connects pilgrims, volunteers, administrators, and helpdesk personnel.

Rather than treating accessibility, volunteer coordination, safety, and communication as separate problems, SAHAYA brings them together into a coordinated system.

The platform enables pilgrims to request assistance, receive volunteer support, access wheelchair-conscious route guidance, communicate through multilingual interfaces, and stay informed about verified safety announcements.

Volunteers receive assistance assignments and navigation support, while administrators can monitor requests, coordinate resources, manage accessibility information, and respond to reported safety concerns.

SAHAYA aims to make pilgrimage experiences more accessible, coordinated, and inclusive, with particular emphasis on elderly and differently abled pilgrims.

## 2. Problem Statement

During large pilgrimage gatherings, several operational challenges can affect the safety and experience of vulnerable pilgrims:

- **Accessibility barriers:** Wheelchair users may encounter stairs, unsuitable surfaces, blocked paths, or inaccessible routes.
- **Volunteer coordination:** Manually identifying and assigning suitable volunteers to assistance requests can delay support.
- **Communication difficulties:** Pilgrims may prefer different regional languages and may struggle to communicate their requirements.
- **Fragmented information:** Important information about facilities, resources, and ghat conditions may not be available through one coordinated platform.
- **Emergency response:** Pilgrims need accessible ways to request help and communicate their location.
- **Family coordination:** Family members may need a way to monitor a pilgrim's assistance journey.
- **Administrative workload:** Event coordinators need tools to monitor requests, manage volunteers, track resources, and review safety reports.

SAHAYA addresses these challenges through a role-based, multilingual, accessibility-focused assistance ecosystem.

## 3. Proposed Solution

SAHAYA provides an integrated platform with four major operational components:

1. **Pilgrim Assistance:** Enables pilgrims to request help, access essential information, receive updates, and communicate in their preferred language.
2. **Volunteer Coordination:** Helps volunteers receive assignments, manage assistance requests, and support pilgrims through location-aware route guidance.
3. **Administrative Management:** Provides administrators with tools for volunteer coordination, resource monitoring, safety management, and operational insights.
4. **Accessibility and Safety Intelligence:** Combines verified accessible-path information, reported ghat conditions, and safety announcements to support informed decisions.

The system is designed around a simple principle:

**The right assistance, from the right person, through a suitable and verified route, at the right time.**

## 4. Key Features

### 4.1 Intelligent Volunteer Matching and Automatic Assignment

SAHAYA includes an automated volunteer assignment mechanism to reduce the manual effort involved in coordinating assistance.

- Pilgrims can submit assistance requests with their requirements.
- The system evaluates available volunteers using its matching and assignment logic.
- Assignment considers relevant factors such as volunteer availability, suitability, and request requirements.
- Volunteers receive assigned assistance requests through their dashboard.
- Administrators can monitor assistance demand and volunteer coordination.
- Request and assignment information supports operational tracking.

The objective is to improve volunteer utilization and reduce delays in connecting pilgrims with assistance.

### 4.2 GPS-Based Assistance and Wheelchair-Safe Route Guidance

One of SAHAYA's accessibility-focused features is its route guidance mechanism for wheelchair and mobility assistance.

A conventional shortest-path route may not be suitable for a wheelchair user. A route containing stairs or inaccessible surfaces can make an otherwise short journey unsafe or impractical.

SAHAYA addresses this by using administrator-mapped and verified accessible path segments.

**How it works:**

1. A pilgrim requesting wheelchair or mobility assistance can optionally provide pickup GPS coordinates and select a destination point on the map.
2. The assigned volunteer can share their current GPS location.
3. The volunteer can request a route plan for the assistance journey.
4. The route engine evaluates administrator-mapped path segments.
5. Only segments marked as wheelchair accessible, verified, stair-free, and not closed are eligible.
6. Reported congestion conditions can influence route selection.
7. If a safe, verified connection cannot be established, the system refuses to invent a route and requests staff verification.

**Administrator-supported accessibility mapping:**

Administrators can add accessible path segments through:

`Ghat Map → Add Accessible Path Segment`

They can select two map points and record:

- Accessibility verification status.
- Presence of stairs.
- Path surface information.
- Reported congestion condition.
- Other relevant path information.

This creates a structured accessibility network that can support wheelchair-conscious route planning.

**Important:** OpenStreetMap provides the underlying map display; it does not independently establish wheelchair accessibility. Real-world paths must be mapped and verified by authorized personnel.

### 4.3 Multilingual User Interface

SAHAYA is designed for pilgrims who may not be comfortable using English.

The application supports six languages:

| Language | Locale |
|---|---|
| English | en-IN |
| Telugu | te-IN |
| Hindi | hi-IN |
| Tamil | ta-IN |
| Kannada | kn-IN |
| Malayalam | ml-IN |

The language selector is integrated into the application.

The multilingual implementation is intended to provide a consistent experience across the application rather than translating only the landing page.

Language selection is shared with the voice companion and updates the interface without requiring a page reload.

### 4.4 SAHAYA Voice Companion

SAHAYA includes an integrated voice-enabled assistant accessible through a floating microphone button after login.

It combines text-based interaction, browser speech recognition, and spoken responses.

**Capabilities:**

- Text-based conversation.
- Voice input through browser speech recognition.
- Spoken responses in the currently selected application language.
- Conversation history within the active browser session.
- Language synchronization with the application's language selector.
- Server-side speech synthesis using Azure AI Speech when configured.
- Language-matched browser speech synthesis as a fallback when an appropriate voice is available.

The companion supports six language-specific Azure Neural voices:

| Language | Azure Neural Voice |
|---|---|
| English | en-IN-NeerjaNeural |
| Telugu | te-IN-ShrutiNeural |
| Hindi | hi-IN-SwaraNeural |
| Tamil | ta-IN-PallaviNeural |
| Kannada | kn-IN-SapnaNeural |
| Malayalam | ml-IN-SobhanaNeural |

The assistant can provide guidance without requiring an external AI key through built-in multilingual responses.

For provider-powered natural-language responses, an optional compatible AI provider can be configured using server-side environment variables.

The assistant is designed as an information and guidance interface. It does not independently create assistance requests, assign volunteers, access GPS, or trigger SOS operations.

### 4.5 SOS and Emergency Assistance

SAHAYA includes emergency assistance functionality to help pilgrims communicate urgent assistance requirements.

- Pilgrims can initiate an SOS request through the application.
- Emergency assistance information can be made available to the relevant operational dashboard.
- Administrators and support personnel can monitor reported assistance requirements.
- The system complements existing on-ground emergency response arrangements.

SAHAYA is not a replacement for emergency services. In India, immediate emergencies should be reported through 112 or 108, along with nearby event staff or police.

### 4.6 Family Tracking and Assistance Monitoring

SAHAYA includes family-oriented tracking functionality to help support coordination during a pilgrim's assistance journey.

The tracking interface is designed to provide a way to follow relevant assistance and location information, subject to the application's implemented tracking workflow and location permissions.

Location sharing requires appropriate user permission and device/browser support.

### 4.7 Ghat Resources and Inventory Management

The Ghat Resources module supports administrative monitoring of essential resources and equipment.

It includes:

- Ghat-wise resource information.
- Equipment inventory management.
- Resource availability monitoring.
- Summary statistics and KPI cards.
- Administrative inventory updates.
- Database-backed inventory records.

The application includes a diagnostic endpoint:

`GET /api/resources/diagnostics`

This endpoint provides read-only information about the database path and record totals used by the running server.

Bundled demonstration inventory is illustrative and must be verified on-site before operational use.

### 4.8 Preventive Pilgrim Safety

SAHAYA includes a safety management workflow designed to improve access to verified operational information.

**Pilgrim dashboard:**

- Displays coordinator-reported ghat operational status.
- Shows verified safety announcements.
- Provides a safety concern reporting form.

**Admin/Helpdesk Safety Desk:**

- Allows authorized personnel to update ghat operational status.
- Records the information source associated with a status update.
- Supports review and triage of submitted safety reports.
- Allows administrators to publish verified announcements.

The system distinguishes verified information from unknown or unverified conditions.

Ghat status is not automatically derived from crowd-density sensors. Low assistance-request counts must never be interpreted as proof that a location is safe.

### 4.9 Ghat Map and Location Awareness

The platform incorporates map-based functionality to support location awareness and accessibility-related operations.

It supports:

- Map-based location selection.
- Pickup and destination selection for mobility assistance.
- Administrator-managed accessible path segments.
- Volunteer location sharing, subject to permission.
- Route planning using verified accessibility information.

OpenStreetMap is used as the map foundation. Map availability does not guarantee that a route is safe or accessible.

### 4.10 Analytics and Operational Monitoring

SAHAYA provides administrative dashboards and operational summaries to help coordinators understand assistance demand and system activity.

The platform includes operational views such as:

- Assistance demand by ghat.
- Volunteer leaderboard.
- Request and assignment monitoring.
- Resource summaries.
- Safety information.
- Administrative activity and operational insights.

These views are intended to support resource allocation and improve coordination during large-scale events.

## 5. Role-Based System Architecture

SAHAYA separates functionality according to the responsibilities of different users.

| User role | Main responsibilities |
|---|---|
| Pilgrim | Request assistance, access information, use multilingual support, submit SOS and safety concerns, and request mobility support. |
| Volunteer | Receive assistance assignments, manage requests, share location when permitted, and obtain accessible route guidance. |
| Administrator | Manage volunteers, monitor assistance demand, manage resources, map accessible paths, and oversee system operations. |
| Helpdesk | Support assistance coordination, review reported safety concerns, and access relevant operational information. |

Role-based access helps ensure that users interact with the features relevant to their responsibilities.

## 6. System Architecture

SAHAYA uses a lightweight web architecture designed to keep the application straightforward to deploy and maintain.

```text
                  SAHAYA AI PLATFORM
                          |
             ---------------------------
             |            |            |
          Pilgrim      Volunteer   Admin/Helpdesk
          Dashboard    Dashboard    Dashboard
             |            |            |
             ---------------------------
                          |
                    Frontend Layer
                HTML / CSS / JavaScript
                          |
                     REST API
                          |
                  FastAPI Backend
                          |
       -----------------------------------------
       |            |            |             |
    Assistance   Route & GPS   Safety &      Resource
    Matching     Services     Reporting     Management
       |            |            |             |
       -----------------------------------------
                          |
                    SQLite Database
                          |
              Optional External Services
              --------------------------
              |                        |
          Azure Speech            AI Provider
          Services                 (Optional)
```

### Technology Stack

| Layer | Technology |
|---|---|
| Backend | Python, FastAPI |
| Frontend | HTML5, CSS3, Vanilla JavaScript |
| Database | SQLite |
| API communication | REST APIs |
| Mapping | OpenStreetMap |
| Location services | Browser Geolocation API |
| Route guidance | Administrator-mapped accessible path network |
| Speech recognition | Browser Speech Recognition API |
| Speech synthesis | Azure AI Speech Neural TTS and browser speech synthesis fallback |
| Optional AI integration | OpenAI-compatible API provider |
| Testing | Pytest |
| Application delivery | FastAPI static-file serving |

The frontend is served by the FastAPI application, allowing the current application to run as a unified web service.

## 7. Data and Safety Considerations

SAHAYA is designed to support responsible handling of operational and location information.

- Authentication and role-based access protect application functionality.
- Sensitive provider credentials remain on the server side.
- Browser GPS access requires user permission.
- Voice input requires browser microphone permission.
- Conversation history for the voice companion is retained only in the open browser session.
- Safety announcements are intended to be published only after offline verification.
- Accessible routes are generated only from verified eligible path segments.
- Existing database records are preserved during additive migrations.

**Operational responsibility:** SAHAYA is a coordination and decision-support prototype. Real-world deployment requires verified location data, trained personnel, tested emergency workflows, and appropriate operational oversight.

## 8. Installation and Local Setup

### Prerequisites

- Python 3.10 or a compatible supported Python version.
- Git (optional, for cloning the repository).
- A modern web browser.

### Step 1: Clone the repository

```bash
git clone https://github.com/Bhargavi-Baireddy/SAHAYA.git
cd SAHAYA
```

Alternatively, download and extract the project ZIP.

### Step 2: Create a virtual environment

Windows:

```powershell
python -m venv .venv
.venv\Scripts\activate
```

Linux/macOS:

```bash
python3 -m venv .venv
source .venv/bin/activate
```

### Step 3: Install dependencies

```bash
pip install -r requirements.txt
```

### Step 4: Start the application

On Windows, double-click:

```text
run_windows.bat
```

Alternatively, start the server manually:

```bash
python -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

### Step 5: Open SAHAYA

Visit:

```text
http://127.0.0.1:8000
```

For an updated frontend, use Ctrl+F5 to force-refresh the browser.

Sign in using an authorized administrator account to access the administrative modules.

## 9. Database Configuration

The default database is:

```text
sahaya.db
```

It is stored in the project root.

If the environment variable `SAHAYA_DB` is configured, that explicit database path takes precedence.

The application includes database migration logic designed to preserve existing user and inventory records.

If a legacy database contains no ghat records, the migration initializes three clearly labelled demonstration ghats and demo equipment. Existing ghat and user records are not overwritten.

**Important:** Demonstration inventory is not verified real-world inventory. All records must be checked by authorized personnel before an actual event.

## 10. Optional AI and Voice Configuration

SAHAYA can run without external AI credentials using its built-in guidance functionality.

### Optional AI provider

Copy `.env.example` to `.env` as a reference and configure the required values in the server process environment:

```text
OPENAI_API_KEY=your-api-key
SAHAYA_AI_MODEL=your-model-name
SAHAYA_AI_BASE_URL=your-compatible-provider-url
```

The application does not automatically load `.env`. Configure the variables through the hosting platform's environment-variable or secret-management settings.

Never commit actual API keys to GitHub.

### Optional Azure Speech configuration

Create an Azure AI Speech resource and configure:

```text
AZURE_SPEECH_KEY=your-speech-resource-key
AZURE_SPEECH_REGION=your-resource-region
```

Restart the server after configuring these values.

The authenticated endpoint:

```text
POST /api/voice/tts
```

returns a non-cacheable MP3 audio stream.

If Azure Speech is unavailable or not configured, SAHAYA checks for a matching browser voice. It does not intentionally substitute an unrelated language voice.

For further information about supported languages and voices, refer to the official [Azure Speech language and voice support documentation](https://learn.microsoft.com/en-us/azure/ai-services/speech-service/language-support).

## 11. Testing and Quality Assurance

SAHAYA includes an automated test suite covering important application functionality.

The test files include:

```text
tests/
├── test_accessible_routes.py
├── test_api.py
├── test_dispatch.py
├── test_matching.py
├── test_profiles.py
├── test_resources.py
├── test_safety.py
├── test_translation_catalog.py
└── test_v3.py
```

Install development dependencies:

```bash
pip install -r requirements-dev.txt
```

Run the tests:

```bash
python -m pytest -q
```

The tests cover areas including:

- Accessible route eligibility and route planning.
- API behavior and authentication.
- Volunteer assignment and dispatch.
- Volunteer matching.
- Profile functionality.
- Resource management.
- Safety functionality.
- Translation catalog consistency.
- Additional application regression checks.

**Speech testing limitation:** Automated voice tests mock the Azure response. They verify configuration, locale mapping, endpoint behavior, and response handling, but do not establish real-world pronunciation quality. Actual speech verification requires Azure credentials, network access, and listening tests on supported devices.

## 12. Accessibility and Operational Limitations

SAHAYA is designed to improve accessibility, but reliable operation depends on accurate field information and appropriate infrastructure.

| Feature | Requirement or limitation |
|---|---|
| GPS | Device location permission is required. |
| Wheelchair-safe routes | Accessible path segments must be mapped and verified by administrators. |
| Map display | OpenStreetMap display does not prove accessibility. |
| Congestion | Uses staff-reported conditions, not live traffic sensors. |
| Safety status | Uses coordinator-reported information, not automatic crowd-density detection. |
| Voice input | Depends on browser and operating-system speech recognition support. |
| Azure speech | Requires a configured Azure Speech resource, network access, quota, and billing. |
| AI responses | External AI responses require optional provider configuration. |
| Emergency response | Does not replace 108, 112, police, medical teams, or event-control operations. |

The prototype does not currently provide turn-by-turn voice navigation or live traffic feeds.

Real-world operation requires on-site path mapping, accessibility verification, updated operational information, and trained event personnel.

## 13. Project Highlights

SAHAYA brings several important capabilities into one coordinated platform:

- Accessibility-focused pilgrimage assistance.
- Automated volunteer matching and assignment.
- GPS-supported wheelchair assistance.
- Route guidance based on verified, administrator-mapped accessible paths.
- Six-language application interface.
- Multilingual voice and text companion.
- Pilgrim SOS and assistance workflows.
- Family-oriented tracking functionality.
- Ghat-wise resource and inventory management.
- Preventive safety reporting and verified announcements.
- Role-based dashboards for pilgrims, volunteers, administrators, and helpdesk personnel.
- Operational analytics and monitoring.
- Automated tests for important application modules.

The central idea is to move beyond a conventional information portal and provide an integrated assistance and coordination system for vulnerable pilgrims.

## 14. Future Scope

Potential future enhancements include:

- Integration with additional verified GIS datasets for more comprehensive accessibility mapping.
- Field-level accessibility verification workflows using authorized personnel and location-based reporting.
- Integration with live operational feeds where reliable infrastructure and permissions are available.
- Enhanced route guidance and navigation assistance.
- Expanded regional-language speech verification.
- Integration with verified emergency and medical response systems.
- Scalable database infrastructure for larger deployments.
- Advanced demand forecasting and operational planning using validated historical data.

These are potential extensions and should not be interpreted as currently implemented capabilities.

## 15. Important Project Information

**Project:** SAHAYA AI  
**Version:** 4.4.1  
**Repository:** https://github.com/Bhargavi-Baireddy/SAHAYA  
**Primary objective:** Accessible, coordinated, multilingual assistance for elderly and differently abled pilgrims.

---

## Our Vision

A pilgrimage should be accessible to everyone, regardless of age, mobility, or language.

SAHAYA AI aims to bring technology, volunteers, administrators, and verified location information together to make that possible.

**SAHAYA — Because every pilgrim deserves a safe, supported, and inclusive journey.**
