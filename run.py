import os
import subprocess
import sys
import threading
import time

def run_backend():
    print("Starting Backend...")
    subprocess.run([sys.executable, "backend/main.py"], cwd=os.getcwd())

def run_frontend():
    print("Starting Frontend (Dev Mode)...")
    # In a real deployment we'd build, but for dev we run the dev server
    # However, our main.py expects a build. 
    # Let's run the dev server for now for better DX, 
    # but the user asked for a "desktop app" feel, so maybe serving build is better?
    # Actually, let's just run the build command first, then serve.
    # But for development, we want hot reload.
    # Let's just print instructions for now or run the dev server.
    subprocess.run(["npm", "run", "dev"], cwd=os.path.join(os.getcwd(), "frontend"), shell=True)

if __name__ == "__main__":
    # Install python deps if needed
    print("Installing Python dependencies...")
    subprocess.run([sys.executable, "-m", "pip", "install", "-r", "backend/requirements.txt"])
    
    # Install node deps if needed
    if not os.path.exists("frontend/node_modules"):
        print("Installing Node dependencies...")
        subprocess.run(["npm", "install"], cwd=os.path.join(os.getcwd(), "frontend"), shell=True)

    # Build frontend
    print("Building Frontend...")
    subprocess.run(["npm", "run", "build"], cwd=os.path.join(os.getcwd(), "frontend"), shell=True)

    print("Starting Application...")
    run_backend()
