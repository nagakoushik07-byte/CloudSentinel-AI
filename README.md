# CloudSentinel AI

CloudSentinel AI is a cloud monitoring and cost optimization project that I'm building to make it easier to understand cloud usage and identify areas where money and resources can be saved.

The idea is to bring cloud cost information, resource monitoring and optimization recommendations together in one dashboard.

## About the Project

Managing cloud resources can become difficult as applications grow. It is also easy to spend money on resources that are not being used efficiently.

CloudSentinel AI aims to solve this problem by providing a simple dashboard where users can monitor their cloud environment and understand possible ways to optimize it.

I'm building this project with a focus on real cloud data rather than displaying sample values just to make the dashboard look populated.

## Features

- Dashboard for cloud cost and resource information
- Cloud spending analytics
- Resource monitoring
- Identification of potentially underutilized resources
- AI-assisted optimization recommendations
- Optimization workflow management
- AWS account integration (in development)

## Technologies Used

**Frontend**
- React.js
- Vite
- CSS

**Backend**
- Python
- FastAPI
- SQLite

**Cloud**
- Amazon Web Services (AWS)

## Project Structure

```text
CloudSentinel-AI/
│
├── backend/
│   └── app.py
│
├── frontend/
│   ├── src/
│   └── package.json
│
├── README.md
└── .gitignore
```

## Running the Project Locally

### Backend Setup

Clone the repository:

```bash
git clone YOUR_REPOSITORY_URL
cd CloudSentinel-AI
```

Move into the backend folder:

```bash
cd backend
```

Create a virtual environment:

```bash
py -m venv venv
```

Activate it on Windows:

```powershell
.\venv\Scripts\Activate.ps1
```

Install the required packages:

```bash
pip install fastapi uvicorn
```

Start the backend:

```bash
uvicorn app:app --reload
```

The backend will run at:

`http://127.0.0.1:8000`

API documentation:

`http://127.0.0.1:8000/docs`

### Frontend Setup

Open another terminal and move into the frontend folder:

```bash
cd frontend
```

Install dependencies:

```bash
npm install
```

Start the development server:

```bash
npm run dev
```

Open the local URL displayed in the terminal.

## Current Status

The frontend and backend are being developed, and the application currently supports a disconnected AWS state.

Live AWS integration, real billing data, and production-level security are still part of the development work.

The application is designed not to display fabricated billing or resource information when actual cloud data is unavailable.

## What's Next

- Complete AWS account integration.
- Retrieve actual cloud billing information.
- Monitor real AWS resources.
- Improve the optimization recommendation system.
- Add proper authentication and security.
- Test the application with a real AWS environment.

## Why I Built This

I wanted to build something that combines cloud computing, backend development and AI.

This project is also an opportunity for me to understand how cloud infrastructure works in real applications and how intelligent systems can help reduce unnecessary cloud costs.

## License

This project is currently being developed for learning and portfolio purposes.