# Deployment Guide

## Option 1: Free Online Deployment (Recommended)

We recommend using **Vercel** to host this application for free. Since the app is a static React frontend (the Python backend is not required for the core logic), Vercel is the perfect host.

### How to Deploy
1.  Push your code to a GitHub repository.
2.  Go to [Vercel.com](https://vercel.com) and sign up/login.
3.  Click **"Add New..."** -> **"Project"**.
4.  Import your GitHub repository.
5.  **Framework Preset**: Vercel should automatically detect `Vite`. If not, select `Vite`.
6.  **Root Directory**: Click "Edit" and select `frontend`.
7.  Click **Deploy**.

Your app will be online in a few seconds!

---

## Option 2: Run Locally / Self-Hosted (Docker)

If you want to run the app on any machine (Windows, Mac, Linux) without installing Node.js or Python manually, use Docker.

### Prerequisites
- Install [Docker Desktop](https://www.docker.com/products/docker-desktop/).

### Windows
1.  Double-click `deploy.bat`.
2.  The app will build and open in your browser at `http://localhost:8000`.

### Mac / Linux
1.  Open a terminal.
2.  Run:
    ```bash
    docker-compose up --build
    ```
3.  Open `http://localhost:8000`.
