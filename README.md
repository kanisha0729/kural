<div align="center">

<img src="https://img.shields.io/badge/TEAM-KALIBRE-7C3AED?style=for-the-badge&labelColor=111827" />
<img src="https://img.shields.io/badge/INDIA_RUNS_ON_VOICE-ROUND_2-0891B2?style=for-the-badge&labelColor=111827" />

<br/><br/>

# 🗣️ KURAL | குரல்

### Your Voice. Your Community. Your Right to Be Heard.

**A Voice-First Civic Complaint Assistant**

A multilingual conversational platform that explores a simpler way to report civic infrastructure problems through natural speech.

<br/>

<img src="https://img.shields.io/badge/HTML5-E34F26?style=flat-square&logo=html5&logoColor=white"/>
<img src="https://img.shields.io/badge/CSS3-1572B6?style=flat-square&logo=css3&logoColor=white"/>
<img src="https://img.shields.io/badge/JavaScript-F7DF1E?style=flat-square&logo=javascript&logoColor=black"/>
<img src="https://img.shields.io/badge/Google_Gemini-8E75B2?style=flat-square&logo=googlegemini&logoColor=white"/>
<img src="https://img.shields.io/badge/Docker-2496ED?style=flat-square&logo=docker&logoColor=white"/>
<img src="https://img.shields.io/badge/OpenStreetMap-7EBC6F?style=flat-square&logo=openstreetmap&logoColor=white"/>

<br/><br/>

**Tamil • English • Voice-first interaction**

</div>

---

## ✨ The Vision

Civic problems shouldn't require complicated forms, lengthy applications or digital literacy.

A broken streetlight. An overflowing garbage bin. A damaged road. A leaking water pipeline.

People should be able to report these problems simply by speaking.

**Kural (குரல்)** — meaning *voice* — explores this idea through an accessible, multilingual conversational interface that helps residents describe civic issues, identify locations and review their complaints before confirmation.

Our approach combines speech technologies, natural-language understanding and location services to demonstrate a more intuitive civic reporting experience.

---

## 🚀 What Makes Kural Different?

<table>
<tr>
<td width="50%" valign="top">

### 🎙️ Voice-First Experience

Describe problems naturally instead of filling lengthy forms.

### 🌐 Multilingual Interaction

Tamil and English interface with support for selected Romanised Tamil expressions.

### 🧠 Intelligent Understanding

Rule-based complaint extraction with optional Gemini-powered interpretation.

</td>
<td width="50%" valign="top">

### 📍 Location Awareness

Spoken locations, browser GPS and OpenStreetMap-based lookup.

### 💬 Conversational Clarification

Requests missing information instead of proceeding with incomplete details.

### ✅ User-Controlled Confirmation

Reads back the interpreted complaint before generating a demo registration.

</td>
</tr>
</table>

---

## 🔄 How It Works

<div align="center">

| Stage | Process | Description |
|:---:|---|---|
| 01 | 🎤 Speak | Describe the civic issue naturally. |
| 02 | 🧠 Understand | Identify the issue category and relevant details. |
| 03 | 📍 Locate | Extract the location or use GPS permission. |
| 04 | 💬 Clarify | Ask follow-up questions when information is missing. |
| 05 | 🔊 Review | Read back the interpreted complaint. |
| 06 | ✅ Confirm | Allow the resident to approve or reject it. |
| 07 | 📋 Register | Generate a simulated complaint reference. |
| 08 | 🔎 Track | Explore the simulated status workflow. |

</div>

---

## 🛠️ Technology Architecture

| Layer | Technologies |
|---|---|
| Frontend | HTML5, CSS3, JavaScript |
| Speech Recognition | Web Speech API |
| Speech Synthesis | Browser Speech Synthesis API |
| AI Integration | Google Gemini API |
| Location Services | Browser Geolocation API |
| Geocoding & Maps | OpenStreetMap / Nominatim |
| Web Server | Nginx |
| Deployment | Docker Compose |
| Local Persistence | Browser localStorage |

---

## ⚡ Get Started

Run Kural locally in a few steps.

### Prerequisites

- Git
- Docker Desktop with Docker Compose
- A modern browser

### 1. Clone the repository

```bash
git clone https://github.com/kanisha0729/kural.git
```

### 2. Navigate to the project

```bash
cd kural
```

### 3. Start the application

```bash
docker compose up
```

### 4. Launch Kural

Open your browser and visit:

**http://localhost:3000**

No API key or `.env` file is required for the basic application or demo mode.

To stop the application, press `Ctrl + C` in the terminal.

---

## 🤖 Optional AI Integration

Kural includes an optional Google Gemini integration for interpreting less predictable natural-language inputs.

- Supports additional natural-language understanding.
- Uses `gemini-2.5-flash` as the current default model.
- Allows users to configure their own API key through the interface.
- Falls back to rule-based parsing when AI mode is not configured.

> **Security note:** API keys are stored in browser localStorage in the current prototype. This is not suitable for production secret management. A production implementation should use a secure backend.

---

## 🧪 Explore Demo Mode

Want to experience Kural without enabling your microphone?

The built-in demo mode allows reviewers to explore predefined scenarios, including:

- Streetlight complaints
- Water-related issues
- Road damage
- Garbage accumulation
- Drainage problems
- Clarification and confirmation interactions
- Simulated complaint status progression

---

## 📂 Project Structure

```text
kural/
│
├── public/
│   ├── index.html
│   ├── style.css
│   ├── logic.js
│   └── app.js
│
├── docs/
│   └── testing-report.md
│
└── docker-compose.yml
```

| File | Responsibility |
|---|---|
| `index.html` | Application interface |
| `style.css` | UI styling and responsiveness |
| `logic.js` | Basic issue and location parsing |
| `app.js` | Application logic, conversation flow and speech interaction |
| `docker-compose.yml` | Nginx-based local deployment |
| `docs/testing-report.md` | Development testing observations |

---

## ⚠️ Current Implementation & Scope

Kural is a functional web prototype demonstrating a voice-first civic reporting workflow. It is not yet connected to an operational government grievance system.

| Implemented | Requires Future Development |
|---|---|
| Voice-based interaction | Actual municipal complaint submission |
| Tamil and English interface | Verified government integrations |
| Basic complaint extraction | Production-grade AI infrastructure |
| Optional Gemini integration | Secure backend credential management |
| Complaint read-back | Official complaint acknowledgement |
| Simulated reference IDs | Government-issued complaint IDs |
| Simulated status workflow | Live complaint tracking |
| Browser GPS and map lookup | Production-grade location validation |
| Local browser storage | Secure persistent database |

**Important:** Complaint registration, department assignment, SMS notifications and status updates are simulated. Demo records are stored in browser localStorage. No actual complaint is submitted to a government authority.

---

## 👥 Team Kalibre

<div align="center">

### Built with collaboration and curiosity.

| Team Member |
|:---:|
| **Kanisha M** |
| **B R Devamayookha** |
| **Harshan S** |

</div>

---

<div align="center">

### 🗣️ KURAL · குரல்

**Making civic reporting easier to speak.**

*Built for India Runs on Voice — Round 2.*

<br/>

<img src="https://img.shields.io/badge/Designed_for-Accessibility-0891B2?style=for-the-badge"/>
<img src="https://img.shields.io/badge/Powered_by-Voice-7C3AED?style=for-the-badge"/>

</div>