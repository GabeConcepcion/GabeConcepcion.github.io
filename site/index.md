# Gabriel U. Concepcion (Gabe Concepcion)

IT infrastructure, cloud, and cybersecurity | Texas, USA

[Portfolio](https://gabeconcepcion.com/) · [GitHub](https://github.com/GabeConcepcion) · [LinkedIn](https://www.linkedin.com/in/gabe-concepcion/)

## Professional summary

I graduated from Western Governors University with a B.S. in Software Engineering in April 2026. I’m pursuing roles in IT support, systems administration, cloud operations, and cybersecurity. My work includes monitoring Windows sign-ins in Azure, investigating compromised accounts, and building a real-time accessibility system that uses computer vision to control a virtual hockey goalie.

## Certifications

- AWS Certified Cloud Practitioner and CompTIA Project+
- CompTIA Security+ in progress
- Previously earned CompTIA A+ (expired December 2024) and ITIL 4 Foundation (expired May 2025)

## Featured projects

### Azure Honeypot & Sign-In Monitoring

I deployed a Windows virtual machine in Azure and configured network security groups to allow inbound sign-in attempts. Azure Log Analytics collected failed sign-ins recorded as Windows Security Event ID 4625. I wrote Kusto Query Language (KQL) queries to visualize authentication patterns and the estimated locations of source IP addresses in Microsoft Sentinel.

[Azure honeypot deployment report](https://github.com/GabeConcepcion/Honeypot-Report)

### Real-Time Goalie Assistance with Computer Vision

**Original accessibility system (closed source).** I built a Windows application that controls a goalie during offline play in a hockey video game. It processes live 1080p HDMI video, tracks the puck and skaters, anticipates passes and shots, and sends movement commands through a virtual gamepad.

- **Computer vision.** I labeled video frames and trained the initial puck detector with YOLO. The current pipeline uses Python, OpenCV, GPU acceleration, and TrackNet to locate the puck across consecutive frames. Rink markings provide a reference for measuring positions as the camera moves.
- **Tracking.** OSNet appearance features and a Kalman filter help maintain skater identities. Tracking the stick blade reveals forehand and backhand changes. When the puck disappears behind a skater, the tracker estimates its position from recent motion.
- **Latency.** The HDMI capture card added about 70 ms of delay, just over four frames at 60 fps. After each frame arrived, the software took less than 8 ms for computer vision, tracking, prediction, and virtual gamepad command generation, excluding timing jitter.
- **Predictive control.** The controller uses the shooting angle, puck trajectory, and potential pass receivers to choose a target position.
- **Reverse engineering and validation.** I used Ghidra to investigate how the software interprets controller input. A Windows test harness compared timed commands with movement in subsequent video frames. In one lateral movement test, the goalie began moving at roughly 33% of analog stick travel.

**Public demonstration.** The staged replay illustrates the tracking overlays. The separate browser simulator uses synthetic puck and skater positions and a simplified controller. Visitors can vary capture delay and shot speed, compare prediction settings, and inspect the decision log. Save percentages describe the visitor’s simulated session only. The original vision models and controller remain private.

[Engineering case study and architecture diagram](https://gabeconcepcion.com/#goalie-case-study) · [Staged replay](https://gabeconcepcion.com/#kinematics-project) · [Interactive browser simulator](https://gabeconcepcion.com/simulator/)

## Security investigations

- [Tracing Lateral Movement Through Remote Desktop](https://github.com/GabeConcepcion/Threat-Hunting-Reports/blob/main/Dissecting-RDP-Compromise.md) — I correlated successful and failed Windows sign-ins with Remote Desktop client logs to reconstruct connections between systems.
- [Investigating a Compromised Finance Account](https://github.com/GabeConcepcion/Threat-Hunting-Reports/blob/main/Finance-User-Breach.md) — I reviewed sign-in records after a phishing incident and audited account permissions to assess potential exposure.

[All investigation reports](https://github.com/GabeConcepcion/Threat-Hunting-Reports)

## Technical skills

- **Cloud and identity** — Azure Virtual Machines, network security groups, Log Analytics, Microsoft Entra ID, Active Directory.
- **Systems administration** — Windows 10/11, Windows Server, PowerShell, Event Viewer, Microsoft 365 administration.
- **Networking** — TCP/IP, DNS, DHCP, RDP, VPN, firewall rules, packet inspection, port diagnostics.
- **Security monitoring** — Microsoft Sentinel, KQL, SPL, Sysmon, Defender for Endpoint, Tenable Nessus, DISA STIG, MITRE ATT&CK, threat hunting, incident triage.
- **Engineering** — Python, JavaScript, OpenCV, Ghidra, hardware integration, automated testing, latency analysis.

## Portfolio deployment

I configured GitHub Actions to publish the site to GitHub Pages. The workflow hashes the stylesheet and simulator script so changed files receive new URLs and visitors can retrieve the latest versions through Cloudflare. It also generates the dedicated simulator page for direct sharing.

[Portfolio repository](https://github.com/GabeConcepcion/GabeConcepcion.github.io) · [Deployment workflow](https://github.com/GabeConcepcion/GabeConcepcion.github.io/blob/main/.github/workflows/pages.yml)
