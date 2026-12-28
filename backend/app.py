

import os
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from datetime import datetime
import json
import sqlite3
from pathlib import Path

app = FastAPI(
    title="CloudSentinel AI",
    description="Cloud Cost Intelligence and Optimization Platform",
    version="5.0.0"
)

# --------------------------------------------------
# CORS CONFIGURATION
# --------------------------------------------------

# Set FRONTEND_URL in your hosting provider to your deployed frontend URL.
# Local development URLs remain enabled.
frontend_url = os.getenv("FRONTEND_URL", "").strip().rstrip("/")

allowed_origins = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
]

if frontend_url and frontend_url not in allowed_origins:
    allowed_origins.append(frontend_url)

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# --------------------------------------------------
# SIMULATED CLOUD RESOURCES
# --------------------------------------------------

resources = [
    {
        "resource_id": "i-001",
        "resource_name": "production-server-01",
        "name": "production-server-01",
        "resource_type": "EC2",
        "instance_type": "t3.large",
        "configuration": "EC2 t3.large",
        "cpu_utilization": 8,
        "memory_utilization": 18,
        "network_activity": 2,
        "disk_activity": 12,
        "usage_pattern": "Consistently low",
        "runtime_hours": 24,
        "monthly_cost": 92,
        "status": "Idle"
    },
    {
        "resource_id": "i-002",
        "resource_name": "analytics-worker-02",
        "name": "analytics-worker-02",
        "resource_type": "EC2",
        "instance_type": "m5.xlarge",
        "configuration": "EC2 m5.xlarge",
        "cpu_utilization": 18,
        "memory_utilization": 35,
        "network_activity": 8,
        "disk_activity": 42,
        "usage_pattern": "Occasional activity",
        "runtime_hours": 24,
        "monthly_cost": 185,
        "status": "Underutilized"
    },
    {
        "resource_id": "i-003",
        "resource_name": "development-server-03",
        "name": "development-server-03",
        "resource_type": "EC2",
        "instance_type": "t3.medium",
        "configuration": "EC2 t3.medium",
        "cpu_utilization": 4,
        "memory_utilization": 8,
        "network_activity": 1,
        "disk_activity": 5,
        "usage_pattern": "Consistently low",
        "runtime_hours": 24,
        "monthly_cost": 46,
        "status": "Idle"
    },
    {
        "resource_id": "i-004",
        "resource_name": "api-server-04",
        "name": "api-server-04",
        "resource_type": "EC2",
        "instance_type": "t3.large",
        "configuration": "EC2 t3.large",
        "cpu_utilization": 54,
        "memory_utilization": 68,
        "network_activity": 45,
        "disk_activity": 62,
        "usage_pattern": "Consistent activity",
        "runtime_hours": 24,
        "monthly_cost": 92,
        "status": "Healthy"
    }
]

# --------------------------------------------------
# SQLITE DATABASE
# --------------------------------------------------

DATABASE_PATH = Path(__file__).resolve().parent / "cloudsentinel.db"


def get_database_connection():
    connection = sqlite3.connect(DATABASE_PATH)
    connection.row_factory = sqlite3.Row
    return connection


def initialize_database():

    with get_database_connection() as connection:

        connection.execute(
            """
            CREATE TABLE IF NOT EXISTS optimization_workflows (
                resource_id TEXT PRIMARY KEY,
                workflow_json TEXT NOT NULL,
                updated_at TEXT NOT NULL
            )
            """
        )

        connection.execute(
            """
            CREATE TABLE IF NOT EXISTS optimization_audit_logs (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                resource_id TEXT NOT NULL,
                resource_name TEXT NOT NULL,
                event_type TEXT NOT NULL,
                previous_status TEXT,
                new_status TEXT NOT NULL,
                description TEXT NOT NULL,
                estimated_monthly_savings REAL DEFAULT 0,
                estimated_annual_savings REAL DEFAULT 0,
                details_json TEXT,
                created_at TEXT NOT NULL
            )
            """
        )

        connection.execute(
            """
            CREATE INDEX IF NOT EXISTS idx_audit_created_at
            ON optimization_audit_logs(created_at)
            """
        )


def load_saved_workflows():

    saved_workflows = {}

    with get_database_connection() as connection:

        rows = connection.execute(
            "SELECT resource_id, workflow_json FROM optimization_workflows"
        ).fetchall()

    for row in rows:

        try:
            saved_workflows[row["resource_id"]] = json.loads(
                row["workflow_json"]
            )
        except (json.JSONDecodeError, TypeError):
            continue

    return saved_workflows


def save_workflow(workflow):

    with get_database_connection() as connection:

        connection.execute(
            """
            INSERT INTO optimization_workflows
            (resource_id, workflow_json, updated_at)
            VALUES (?, ?, ?)

            ON CONFLICT(resource_id) DO UPDATE SET
                workflow_json = excluded.workflow_json,
                updated_at = excluded.updated_at
            """,
            (
                workflow["resource_id"],
                json.dumps(workflow),
                datetime.now().isoformat()
            )
        )


def log_audit_event(
    workflow,
    event_type,
    previous_status,
    new_status,
    description,
    details=None
):

    timestamp = datetime.now().isoformat()

    with get_database_connection() as connection:

        connection.execute(
            """
            INSERT INTO optimization_audit_logs (
                resource_id,
                resource_name,
                event_type,
                previous_status,
                new_status,
                description,
                estimated_monthly_savings,
                estimated_annual_savings,
                details_json,
                created_at
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                workflow["resource_id"],
                workflow["resource_name"],
                event_type,
                previous_status,
                new_status,
                description,
                workflow.get("estimated_monthly_savings", 0),
                workflow.get("estimated_annual_savings", 0),
                json.dumps(details or {}),
                timestamp
            )
        )


initialize_database()
optimization_workflow = load_saved_workflows()

# --------------------------------------------------
# EXPLAINABLE ANALYSIS ENGINE
# --------------------------------------------------

def analyze_resources():

    recommendations = []

    for resource in resources:

        cpu = resource["cpu_utilization"]
        memory = resource["memory_utilization"]
        network = resource["network_activity"]
        disk = resource["disk_activity"]
        usage = resource["usage_pattern"]
        cost = resource["monthly_cost"]

        evidence = []

        if cpu < 10:
            evidence.append(f"CPU utilization is only {cpu}%")

        if memory < 20:
            evidence.append(f"Memory utilization is only {memory}%")

        if network < 5:
            evidence.append(f"Network activity is only {network}%")

        if disk < 20:
            evidence.append(f"Disk activity is only {disk}%")

        if usage == "Consistently low":
            evidence.append(
                "Usage pattern indicates consistently low activity"
            )

        is_idle = (
            cpu < 10
            and memory < 20
            and network < 5
            and disk < 20
            and usage == "Consistently low"
        )

        is_underutilized = (
            cpu < 30
            and memory < 50
            and network < 15
            and disk < 50
            and usage != "Consistent activity"
        )

        if is_idle:

            saving_rate = 0.70

            recommendation = {
                "recommendation_type": "Potentially Idle",
                "priority": "High",
                "confidence_score": 95,
                "risk_level": "High",
                "reason": (
                    "Multiple utilization metrics are extremely low. "
                    "This resource may be running without meaningful workload."
                ),
                "recommended_action": (
                    "Review dependencies, backups and scheduled tasks. "
                    "Consider stopping the resource only after administrator approval."
                )
            }

        elif is_underutilized:

            saving_rate = 0.50

            recommendation = {
                "recommendation_type": "Potentially Underutilized",
                "priority": "Medium",
                "confidence_score": 80,
                "risk_level": "Medium",
                "reason": (
                    "CPU, memory, network and disk utilization suggest "
                    "that this resource may have more capacity than required."
                ),
                "recommended_action": (
                    "Evaluate a smaller instance type. "
                    "Test workload performance before making changes."
                )
            }

        else:
            continue

        monthly_savings = round(cost * saving_rate, 2)

        recommendations.append({
            "resource_id": resource["resource_id"],
            "resource_name": resource["resource_name"],
            "name": resource["resource_name"],
            "priority": recommendation["priority"],
            "reason": recommendation["reason"],
            "recommended_action": recommendation["recommended_action"],
            "recommendation_type": recommendation["recommendation_type"],
            "confidence_score": recommendation["confidence_score"],
            "risk_level": recommendation["risk_level"],
            "evidence": evidence,
            "cpu_utilization": cpu,
            "memory_utilization": memory,
            "network_activity": network,
            "disk_activity": disk,
            "usage_pattern": usage,
            "runtime_hours": resource["runtime_hours"],
            "monthly_cost": cost,
            "monthly_savings": monthly_savings,
            "annual_savings": round(monthly_savings * 12, 2),
            "potential_monthly_savings": monthly_savings,
            "potential_annual_savings": round(monthly_savings * 12, 2),
            "requires_approval": True,
            "status": "Pending Review"
        })

    return recommendations


# --------------------------------------------------
# WORKFLOW HELPERS
# --------------------------------------------------

def get_recommendation(resource_id):

    recommendations = analyze_resources()

    for recommendation in recommendations:

        if recommendation["resource_id"] == resource_id:
            return recommendation

    raise HTTPException(
        status_code=404,
        detail="No optimization recommendation found for this resource."
    )


def get_workflow(resource_id):

    if resource_id not in optimization_workflow:

        recommendation = get_recommendation(resource_id)

        optimization_workflow[resource_id] = {
            "resource_id": resource_id,
            "resource_name": recommendation["resource_name"],
            "status": "Pending Review",
            "approved": False,
            "simulated": False,
            "rolled_back": False,
            "original_monthly_cost": recommendation["monthly_cost"],
            "simulated_monthly_cost": None,
            "estimated_monthly_savings": 0,
            "estimated_annual_savings": 0,
            "approved_at": None,
            "simulated_at": None,
            "rollback_at": None,
            "rollback_plan": (
                "Restore the original resource configuration "
                "and verify workload health."
            )
        }

        save_workflow(optimization_workflow[resource_id])

    return optimization_workflow[resource_id]


# --------------------------------------------------
# HOME
# --------------------------------------------------

@app.get("/")
def home():

    return {
        "message": "Welcome to CloudSentinel AI",
        "version": "5.0.0",
        "status": "Running",
        "data_source": "Simulated AWS telemetry"
    }


# --------------------------------------------------
# HEALTH
# --------------------------------------------------

@app.get("/api/health")
def health_check():

    return {
        "status": "healthy",
        "timestamp": datetime.now().isoformat()
    }


# --------------------------------------------------
# DASHBOARD
# --------------------------------------------------

@app.get("/api/dashboard")
def get_dashboard():

    total_cost = sum(
        item["monthly_cost"] for item in resources
    )

    recommendations = analyze_resources()

    total_savings = sum(
        item["monthly_savings"] for item in recommendations
    )

    return {
        "total_monthly_cost": total_cost,
        "monthly_cost": total_cost,
        "potential_monthly_savings": round(total_savings, 2),
        "potential_annual_savings": round(total_savings * 12, 2),
        "total_resources": len(resources),
        "idle_resources": sum(
            1 for item in resources if item["status"] == "Idle"
        ),
        "underutilized_resources": sum(
            1 for item in resources if item["status"] == "Underutilized"
        ),
        "healthy_resources": sum(
            1 for item in resources if item["status"] == "Healthy"
        ),
        "recommendations_count": len(recommendations),
        "data_source": "Simulated AWS telemetry"
    }


# --------------------------------------------------
# RESOURCES
# --------------------------------------------------

@app.get("/api/resources")
def get_resources():

    return {
        "resources": resources,
        "total_resources": len(resources),
        "data_source": "Simulated AWS telemetry"
    }


# --------------------------------------------------
# ANALYSIS
# --------------------------------------------------

@app.get("/api/analyze")
def get_analysis():

    recommendations = analyze_resources()

    total_savings = sum(
        item["monthly_savings"] for item in recommendations
    )

    return {
        "analysis_type": "Explainable multi-metric rule-based analysis",
        "total_recommendations": len(recommendations),
        "total_monthly_savings": round(total_savings, 2),
        "total_annual_savings": round(total_savings * 12, 2),
        "recommendations": recommendations,
        "data_source": "Simulated AWS telemetry"
    }


# --------------------------------------------------
# OPTIMIZATION WORKFLOW: GET ALL
# --------------------------------------------------

@app.get("/api/optimization")
def get_optimization_workflow():

    recommendations = analyze_resources()

    workflows = []

    for recommendation in recommendations:

        resource_id = recommendation["resource_id"]

        workflows.append(get_workflow(resource_id))

    simulated_savings = sum(
        item["estimated_monthly_savings"]
        for item in workflows
        if item["status"] == "Simulated"
    )

    return {
        "workflows": workflows,
        "total_workflows": len(workflows),
        "approved_count": sum(
            1 for item in workflows if item["approved"]
        ),
        "simulated_count": sum(
            1 for item in workflows if item["simulated"]
        ),
        "rolled_back_count": sum(
            1 for item in workflows if item["rolled_back"]
        ),
        "simulated_monthly_savings": round(simulated_savings, 2),
        "data_source": "Simulated optimization workflow"
    }


# --------------------------------------------------
# OPTIMIZATION: APPROVE
# --------------------------------------------------

@app.post("/api/optimization/approve/{resource_id}")
def approve_optimization(resource_id: str):

    workflow = get_workflow(resource_id)

    if workflow["status"] == "Simulated":
        raise HTTPException(
            status_code=400,
            detail="This optimization has already been simulated."
        )

    if workflow["status"] == "Approved":
        return {
            "message": "Optimization is already approved.",
            "workflow": workflow
        }

    if workflow["status"] == "Rolled Back":
        raise HTTPException(
            status_code=400,
            detail="This workflow has been rolled back."
        )

    previous_status = workflow["status"]

    workflow["approved"] = True
    workflow["status"] = "Approved"
    workflow["approved_at"] = datetime.now().isoformat()

    save_workflow(workflow)

    log_audit_event(
        workflow=workflow,
        event_type="APPROVAL",
        previous_status=previous_status,
        new_status="Approved",
        description="Optimization approved by administrator."
    )

    return {
        "message": "Optimization approved successfully.",
        "workflow": workflow
    }


# --------------------------------------------------
# OPTIMIZATION: SIMULATE
# --------------------------------------------------

@app.post("/api/optimization/simulate/{resource_id}")
def simulate_optimization(resource_id: str):

    workflow = get_workflow(resource_id)

    if not workflow["approved"]:
        raise HTTPException(
            status_code=400,
            detail="Administrator approval is required before simulation."
        )

    if workflow["status"] == "Simulated":
        raise HTTPException(
            status_code=400,
            detail="This optimization has already been simulated."
        )

    recommendation = get_recommendation(resource_id)

    previous_status = workflow["status"]

    original_cost = workflow["original_monthly_cost"]
    estimated_savings = recommendation["monthly_savings"]

    simulated_cost = round(
        original_cost - estimated_savings, 2
    )

    workflow["simulated"] = True
    workflow["rolled_back"] = False
    workflow["status"] = "Simulated"
    workflow["simulated_monthly_cost"] = simulated_cost
    workflow["estimated_monthly_savings"] = estimated_savings
    workflow["estimated_annual_savings"] = round(
        estimated_savings * 12, 2
    )
    workflow["simulated_at"] = datetime.now().isoformat()
    workflow["rollback_at"] = None

    save_workflow(workflow)

    log_audit_event(
        workflow=workflow,
        event_type="SIMULATION",
        previous_status=previous_status,
        new_status="Simulated",
        description="Optimization simulation completed successfully.",
        details={
            "original_monthly_cost": original_cost,
            "simulated_monthly_cost": simulated_cost,
            "estimated_monthly_savings": estimated_savings,
            "execution_mode": "Simulation only",
            "actual_cloud_changes": False
        }
    )

    return {
        "message": "Optimization simulation completed.",
        "workflow": workflow,
        "simulation": {
            "original_monthly_cost": original_cost,
            "simulated_monthly_cost": simulated_cost,
            "estimated_monthly_savings": estimated_savings,
            "estimated_annual_savings": round(
                estimated_savings * 12, 2
            ),
            "execution_mode": "Simulation only",
            "actual_cloud_changes": False
        }
    }


# --------------------------------------------------
# OPTIMIZATION: ROLLBACK SIMULATION
# --------------------------------------------------

@app.post("/api/optimization/rollback/{resource_id}")
def rollback_optimization(resource_id: str):

    workflow = get_workflow(resource_id)

    if workflow["status"] != "Simulated":
        raise HTTPException(
            status_code=400,
            detail="Only a completed simulation can be rolled back."
        )

    previous_status = workflow["status"]

    workflow["status"] = "Rolled Back"
    workflow["rolled_back"] = True
    workflow["simulated"] = False
    workflow["approved"] = False

    workflow["simulated_monthly_cost"] = (
        workflow["original_monthly_cost"]
    )

    workflow["estimated_monthly_savings"] = 0
    workflow["estimated_annual_savings"] = 0
    workflow["rollback_at"] = datetime.now().isoformat()

    save_workflow(workflow)

    log_audit_event(
        workflow=workflow,
        event_type="ROLLBACK",
        previous_status=previous_status,
        new_status="Rolled Back",
        description="Optimization simulation rolled back.",
        details={
            "restored_monthly_cost": workflow["original_monthly_cost"],
            "actual_cloud_changes": False
        }
    )

    return {
        "message": "Simulation rolled back successfully.",
        "workflow": workflow,
        "actual_cloud_changes": False
    }


# --------------------------------------------------
# OPTIMIZATION HISTORY AND AUDIT LOGS
# --------------------------------------------------

@app.get("/api/optimization/history")
def get_optimization_history(limit: int = 100):

    limit = max(1, min(limit, 500))

    with get_database_connection() as connection:

        rows = connection.execute(
            """
            SELECT *
            FROM optimization_audit_logs
            ORDER BY id DESC
            LIMIT ?
            """,
            (limit,)
        ).fetchall()

    history = []

    for row in rows:

        event = dict(row)

        try:
            event["details"] = json.loads(
                event["details_json"] or "{}"
            )
        except (json.JSONDecodeError, TypeError):
            event["details"] = {}

        del event["details_json"]

        history.append(event)

    return {
        "history": history,
        "total_events": len(history),
        "data_source": "CloudSentinel AI SQLite audit database"
    }


# --------------------------------------------------
# COST ANALYTICS
# --------------------------------------------------

@app.get("/api/cost-analytics")
def get_cost_analytics():

    total_cost = sum(
        item["monthly_cost"] for item in resources
    )

    historical_spending = [
        {"month": "July", "cost": 365},
        {"month": "August", "cost": 378},
        {"month": "September", "cost": 390},
        {"month": "October", "cost": 398},
        {"month": "November", "cost": 407},
        {"month": "December", "cost": total_cost}
    ]

    changes = []

    for i in range(1, len(historical_spending)):

        change = (
            historical_spending[i]["cost"]
            - historical_spending[i - 1]["cost"]
        )

        changes.append(change)

    average_change = (
        sum(changes[-4:]) / len(changes[-4:])
        if changes else 0
    )

    forecast = round(total_cost + average_change, 2)

    service_breakdown = {}

    for resource in resources:

        service = resource["resource_type"]

        service_breakdown[service] = (
            service_breakdown.get(service, 0)
            + resource["monthly_cost"]
        )

    service_data = [
        {
            "service": service,
            "cost": cost,
            "percentage": round(
                cost / total_cost * 100, 2
            ) if total_cost else 0
        }
        for service, cost in service_breakdown.items()
    ]

    return {
        "total_monthly_cost": total_cost,
        "current_month_cost": total_cost,
        "historical_spending": historical_spending,
        "spending_trend": historical_spending,
        "forecast": forecast,
        "next_month_forecast": forecast,
        "service_breakdown": service_data,
        "data_source": "Simulated AWS billing data",
        "forecast_type": "Simple trend-based estimate"
    }
