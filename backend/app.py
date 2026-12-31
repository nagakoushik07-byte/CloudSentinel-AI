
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

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "https://cloud-sentinel-ai-red.vercel.app",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# --------------------------------------------------
# SIMULATED CLOUD RESOURCES
# --------------------------------------------------

resources = []  # No AWS account is connected; never show fabricated infrastructure.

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
# SQLITE DATABASE: PERSISTENT OPTIMIZATION WORKFLOWS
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


def load_saved_workflows():
    saved_workflows = {}

    with get_database_connection() as connection:
        rows = connection.execute(
            "SELECT resource_id, workflow_json FROM optimization_workflows"
        ).fetchall()

    for row in rows:
        try:
            saved_workflows[row["resource_id"]] = json.loads(row["workflow_json"])
        except (json.JSONDecodeError, TypeError):
            # Ignore a damaged record instead of preventing the API from starting.
            continue

    return saved_workflows


def save_workflow(workflow):
    with get_database_connection() as connection:
        connection.execute(
            """
            INSERT INTO optimization_workflows (resource_id, workflow_json, updated_at)
            VALUES (?, ?, ?)
            ON CONFLICT(resource_id) DO UPDATE SET
                workflow_json = excluded.workflow_json,
                updated_at = excluded.updated_at
            """,
            (
                workflow["resource_id"],
                json.dumps(workflow),
                datetime.now().isoformat(),
            ),
        )


initialize_database()
optimization_workflow = load_saved_workflows()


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
        "aws_connected": False,
        "data_source": None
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
    return {
        "aws_connected": False,
        "connection_status": "not_connected",
        "total_monthly_cost": None,
        "monthly_cost": None,
        "potential_monthly_savings": None,
        "potential_annual_savings": None,
        "total_resources": 0,
        "idle_resources": 0,
        "underutilized_resources": 0,
        "healthy_resources": 0,
        "recommendations_count": 0,
        "data_source": None,
        "message": "Connect an AWS account to load live cloud data."
    }


# --------------------------------------------------
# RESOURCES
# --------------------------------------------------

@app.get("/api/resources")
def get_resources():
    return {
        "resources": [],
        "total_resources": 0,
        "aws_connected": False,
        "connection_status": "not_connected",
        "data_source": None,
        "message": "No AWS resources available. Connect an AWS account."
    }


# --------------------------------------------------
# ANALYSIS
# --------------------------------------------------

@app.get("/api/analyze")
def get_analysis():
    return {
        "analysis_type": "Unavailable until AWS is connected",
        "total_recommendations": 0,
        "total_monthly_savings": None,
        "total_annual_savings": None,
        "recommendations": [],
        "aws_connected": False,
        "data_source": None,
        "message": "Connect AWS and load real resource metrics before analysis."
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

    workflow["approved"] = True
    workflow["status"] = "Approved"
    workflow["approved_at"] = datetime.now().isoformat()
    save_workflow(workflow)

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

    return {
        "message": "Simulation rolled back successfully.",
        "workflow": workflow,
        "actual_cloud_changes": False
    }


# --------------------------------------------------
# COST ANALYTICS
# --------------------------------------------------

@app.get("/api/cost-analytics")
def get_cost_analytics():
    return {
        "aws_connected": False,
        "connection_status": "not_connected",
        "total_monthly_cost": None,
        "current_month_cost": None,
        "historical_spending": [],
        "spending_trend": [],
        "forecast": None,
        "next_month_forecast": None,
        "service_breakdown": [],
        "data_source": None,
        "forecast_type": None,
        "message": "Connect AWS and enable Cost Explorer to view billing data."
    }
