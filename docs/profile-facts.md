# Verified Profile Facts (Source of Truth)

> **Rule for all AI agents (Codex & Antigravity):** Only display facts, metrics, dates, and URLs verified here (or explicitly confirmed by Piyush). Never invent companies, GPA numbers, testimonials, or unbuilt features. Do **not** commit private phone numbers or personal ID numbers into public website source files.

## Identity & Public Links
- **Name:** Piyush Karnatak
- **Location:** Uttarakhand, India
- **Headline Ideas:** Software & AI Systems Engineer | B.Tech CSE '27
- **GitHub:** `https://github.com/pk002-hunter`
- **LinkedIn:** `https://www.linkedin.com/in/piyush-karnatak-72a6b2378`
- **Public Contact Email (confirm preference before publishing):** `pkarnatak002@gmail.com` or `indianotaku002@gmail.com`

## Education & Leadership
- **Graphic Era Hill University** (Bhimtal, Uttarakhand) — *B.Tech in Computer Science and Engineering* (`Aug 2023 – Expected 2027`, GPA: `7.71/10.00`)
- **Project-Based Learning (PBL) Team Lead** (`Aug 2023 – Present`) — Leading 4-member student teams across full SDLC: system design, peer code reviews, Git workflows, API integration, and ML deployment.

## Verified Tech Stack
- **Languages:** Python, C++ (C++17), Java, JavaScript, SQL
- **Systems & Backend:** Flask, Dash, REST APIs, SQLite3 (WAL mode), CMake, Linux/Bash, systemd, ADB
- **AI & Data:** PyTorch, TensorFlow, Scikit-Learn, XGBoost, SHAP, Transformers, LLMs, ReAct Agents (`google-genai`), Pandas, NetworkX
- **Core CS:** Data Structures & Algorithms (DSA), Object-Oriented Programming (OOP), System Design, DBMS

## Featured Projects (Verified Details)
1. **ALife Swarm — 60-Day Neuroevolutionary Multi-Agent Engine** (`Nov 2026`, C++17 / SQLite3 / CMake / Linux)
   - Headless C++17 simulation engine for 500 autonomous agents designed for continuous low-resource server execution.
   - Uses an $O(1)$ spatial grid hash (`SpatialGrid`) and zero runtime heap allocation to prevent memory fragmentation.
   - SQLite3 WAL persistence with prepared statements and batched commits every 5 generations + atomic `fsync` + rename checkpointing (`checkpoint.tmp` -> `checkpoint.dat`).
   - Automated Ubuntu setup, `systemd` resource-isolated service, `SIGINT`/`SIGTERM` graceful flush, and Bash cron watchdog.

2. **Multilingual Tokenization Optimizer for LLMs** (`May 2026 – Present`, Python / PyTorch / Transformers / NLP)
   - Modular subword tokenizer pipeline addressing token fragmentation in low-resource languages and code syntaxes.
   - Reduced token fragmentation by **15%** across multilingual evaluation datasets without losing reconstruction fidelity.
   - Benchmarked cleanly against BPE and WordPiece baselines on open-source LLMs.

3. **Smart Android Performance Monitor** (`Feb 2025 – Apr 2025`, Python / Flask / Dash / SQLite / ADB / Time-Series ML)
   - Real-time telemetry dashboard interfacing with Android devices over USB and Wi-Fi via ADB to extract CPU, memory, and thermal metrics.
   - Local SQLite storage (`device_metrics.db`) with indexed queries + ARIMA/LSTM forecasting to anticipate thermal throttling and battery bottlenecks.

4. **Explainable House Rent Prediction Engine** (`Jan 2025 – June 2025`, Python / Flask / XGBoost / SHAP / REST API)
   - End-to-end regression pipeline using XGBoost (**90%+ accuracy**) with SHAP (SHapley Additive exPlanations) for transparent amenity-level price attribution.
   - Deployed as a modular RESTful Flask API serving sub-second interpretable predictions.

5. **First Agent — Pure Python ReAct Terminal Assistant** (`Nov 2026`, Python / `google-genai`)
   - Transparent 4-file ReAct (`Thought -> Action -> Observation`) AI agent from scratch without bloated frameworks.
   - Executes OS/file tools (`execute_command`, `read_file`, `write_file`, `list_directory`) safely through a clean loop.

6. **Graph-Based Network Recommender** (`Jan 2025 – June 2025`, Python / Flask / PyTorch Geometric / NetworkX)
   - Link-prediction engine using Graph Neural Networks (GNNs) and Node2Vec, benchmarked against BFS/DFS baselines, with a live Flask visualization UI.
