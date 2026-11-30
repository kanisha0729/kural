# Kural — QA Testing Report

**Project:** Kural — Voice-first Civic Complaint Assistant  
**Hackathon:** India Runs on Voice — Round 2  
**Testing contributor:** B. R. Devamayookha  
**Repository:** kanisha0729/kural  
**Testing environment:** Windows, Docker Desktop, WSL2

## 1. Testing Objective

This report documents independent deployment and usability testing of the Kural prototype.

The objective was to verify that the application could be started using Docker Compose and to identify issues affecting the voice-first user experience.

## 2. Environment and Deployment

- Operating system: Windows
- Container environment: Docker Desktop with WSL2
- Docker version: 29.9.3
- Docker Compose version: 5.7.1

### Deployment procedure

1. Cloned the public Kural repository.
2. Opened the project in Visual Studio Code.
3. Configured Docker Desktop and WSL2.
4. Executed `docker compose up` from the project directory.
5. Verified that the Nginx container started successfully.
6. Opened `http://localhost:3000` in a browser.

**Result: PASS**

The container started successfully and the application interface loaded locally.

## 3. Browser and Voice Testing

### Observation 1: Browser compatibility

Speech recognition was more reliable in Microsoft Edge than in Google Chrome during testing on the available system.

**Impact:** Browser-dependent recognition may affect the consistency of the demonstration and user experience.

**Recommendation:** Test across supported browsers and document the recommended browser for the demo.

### Observation 2: Default language and retry behaviour

The application initially opens in Tamil. When speech recognition fails to capture input, the retry prompts continue in Tamil.

**Impact:** Users who prefer English may find the initial experience confusing.

**Recommendation:** Make the selected language more prominent and ensure retry prompts consistently follow the selected language.

### Observation 3: Microphone control

The interface does not provide a clear, dedicated stop or mute control while the microphone is listening.

**Impact:** Users have limited control over an active listening session.

**Recommendation:** Add an explicit microphone stop/listening toggle and a clear visual listening indicator.

## 4. Test Results

| Test | Result |
|---|---|
| Docker Compose startup | PASS |
| Local application loading | PASS |
| Speech recognition in Edge | More reliable in observed testing |
| Speech recognition in Chrome | Unreliable in observed testing |
| Tamil default and retry behaviour | UX issue identified |
| Explicit microphone stop control | Missing |
| Tamil complaint flow | Further testing required |
| English complaint flow | Further testing required |
| Tanglish complaint flow | Further testing required |
| Missing-information clarification | Further testing required |
| Complaint confirmation and registration | Further testing required |
| Status checking | Further testing required |
| Persistence after refresh | Further testing required |

## 5. Conclusion

The Docker-based deployment was successful, and the application interface loaded locally.

Initial testing identified browser compatibility and microphone-control usability issues that should be reviewed before the final demonstration.

Further functional testing is required to validate the complete complaint lifecycle across Tamil, English and mixed-language input.

This report reflects observations from the tested environment and should not be interpreted as a complete production-readiness assessment.