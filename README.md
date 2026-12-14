# Gabe Concepcion | IT Infrastructure, Cloud & Cybersecurity

[![Live Site](https://img.shields.io/badge/Live_Site-gabeconcepcion.com-38bdf8?style=flat&logo=google-chrome&logoColor=white)](https://gabeconcepcion.com/)
[![GitHub Profile](https://img.shields.io/badge/GitHub-GabeConcepcion-1e293b?style=flat&logo=github&logoColor=white)](https://github.com/GabeConcepcion)
[![LinkedIn](https://img.shields.io/badge/LinkedIn-Gabe_Concepcion-0284c7?style=flat&logo=linkedin&logoColor=white)](https://www.linkedin.com/in/gabe-concepcion/)

This repository powers [gabeconcepcion.com](https://gabeconcepcion.com/). The portfolio covers cloud monitoring, security investigations, and a computer vision project that turns live video into controller input for a virtual hockey goalie.

## Featured projects

- **Azure honeypot.** A Windows virtual machine records failed sign-ins. The project traces Windows Event ID 4625 from collection in Log Analytics to visualization in Microsoft Sentinel using KQL. [Read the deployment report](https://github.com/GabeConcepcion/Honeypot-Report)
- **Real-Time Goalie Assistance with Computer Vision.** I built a computer vision pipeline, a controller, and a Windows test harness to control a hockey goalie in a video game. [Watch the replay and try the simulator](https://gabeconcepcion.com/#kinematics-project) · [Read the engineering case study](https://gabeconcepcion.com/#goalie-case-study)

## CI/CD with GitHub Actions

I built a [two-job workflow](.github/workflows/pages.yml) to publish the portfolio to GitHub Pages. Pushes to `main` trigger deployment only when they change `site/`, `CNAME`, the [portfolio generator](.github/scripts/build_portfolio.py), or the workflow itself. README-only changes skip deployment. You can also run the workflow manually. [View deployment history](https://github.com/GabeConcepcion/GabeConcepcion.github.io/actions/workflows/pages.yml)

| Job | Responsibilities | Token permissions |
| --- | --- | --- |
| Build | Generate the text files and [simulator page](https://gabeconcepcion.com/simulator/), version the assets, and upload the site as a single artifact. | `contents: read`, `pages: read` |
| Deploy | Wait for a successful build with `needs: build`, then publish that artifact through the `github-pages` environment. | `pages: write`, `id-token: write` |

**Deployment reliability.** I separated the jobs after a deployment could not find the site artifact even though the upload step had succeeded. The split keeps publishing permissions out of the build and lets me retry a failed deployment while the artifact is available. [See the first successful two-job run](https://github.com/GabeConcepcion/GabeConcepcion.github.io/actions/runs/49413467973)

**Cache management.** The build adds the first 12 characters of each file's SHA-256 hash to the stylesheet and simulator script URLs. Editing the script gives it a fresh URL while browsers can reuse the unchanged stylesheet. The build also preserves older asset paths for cached pages.

**Content automation.** A [Python script](.github/scripts/build_portfolio.py) extracts static content from [index.html](site/index.html) to generate [index.md](https://gabeconcepcion.com/index.md) and [llms.txt](https://gabeconcepcion.com/llms.txt). Both files ship with the site and stay out of Git. The build fails if required portfolio sections or asset references are missing.

## Goalie Computer Vision Notes

A pass across the net forces the goalie to choose when to move. React too early and the puck carrier can shoot into the exposed corner. React too late and the receiver can score before the goalie arrives.

The [browser simulator](site/assets/goalie/simulator.js) generates puck and skater observations and delivers them to a simplified controller after a configurable delay. The controller estimates the puck’s path from those observations. The original vision models and hardware controller are private.

### Try a controlled comparison

1. [Open the project](https://gabeconcepcion.com/#kinematics-project) and select **Try interactive simulator**.
2. Leave shot speed at **100%** and capture delay at **75 ms**. With prediction enabled, pass across the net and shoot while the puck is still moving. This queues a one-timer.
3. Repeat several times, then turn prediction off and try the same shots from similar positions.
4. Compare saves and attempts for each mode. Open **Engineering View** to inspect the decision log, virtual stick movement, and the difference between the first forecast and the shot path.

The replay depicts a staged play. Save percentages reflect your browser session and depend on shot selection and timing.

| Action | Mouse | Touch | Keyboard |
| --- | --- | --- | --- |
| Move | Move the pointer | Drag on the ice | Arrow keys |
| Pass | Right-click | Tap Pass | P |
| Shoot | Left-click | Tap Shoot | Space |
| Aim | Hold and drag sideways, then release | Drag Shoot sideways, then release | Quick shot only |

## Security investigations

The [investigation reports](https://github.com/GabeConcepcion/Threat-Hunting-Reports) cover Remote Desktop lateral movement and a compromised finance account. The portfolio includes two featured cases in HTML and retrieves additional report links through the GitHub REST API.

## Website implementation

- **Hosting** — GitHub Pages with Cloudflare DNS for the custom domain.
- **Frontend** — HTML, CSS Grid and Flexbox, JavaScript, and Canvas. The [goalie directory](site/assets/goalie/) contains the simulator, replay, poster, and rink artwork.
- **Typography** — Instrument Serif, DM Sans, and DM Mono.
- **Metadata** — Schema.org Person data, Open Graph tags, and a canonical URL.

## Local preview

From the repository root, run `python -m http.server 8000 --bind 127.0.0.1 --directory site` and open [the local portfolio](http://127.0.0.1:8000/).

The [site directory](site/) is the web root. Edit [index.html](site/index.html) for page content, [styles.css](site/assets/css/styles.css) for styling, and [the simulator](site/assets/goalie/simulator.js) for interactive behavior.

### Generated text files

To preview locally, install `beautifulsoup4==4.13.4` in a Python environment and run
`python .github/scripts/build_portfolio.py` from the repository root. When changing
the card layout or adding a new kind of section, check the selectors in that script.
