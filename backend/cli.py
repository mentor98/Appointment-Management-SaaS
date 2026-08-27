"""
CLI Interface & Dispatcher for Appointify Python Core.
Allows zero-dependency integration between Node/Express and the Python backend.
"""

import sys
import json
from api import AppointifyAPI
import test_suite
import unittest
import io


def main():
    if len(sys.argv) < 2:
        print(json.dumps({"error": "No action specified"}))
        sys.exit(1)

    action = sys.argv[1]
    raw_payload = sys.argv[2] if len(sys.argv) > 2 else "{}"

    try:
        data = json.loads(raw_payload) if raw_payload else {}
    except Exception as e:
        print(json.dumps({"error": f"Invalid JSON payload: {str(e)}"}))
        sys.exit(1)

    api = AppointifyAPI()
    biz_id = data.get("business_id", "biz-default-001")

    try:
        if action == "run_tests":
            # Run automated test suite and capture output
            suite = unittest.TestLoader().loadTestsFromModule(test_suite)
            stream = io.StringIO()
            runner = unittest.TextTestRunner(stream=stream, verbosity=2)
            result = runner.run(suite)
            
            output = {
                "success": result.wasSuccessful(),
                "tests_run": result.testsRun,
                "failures": len(result.failures),
                "errors": len(result.errors),
                "logs": stream.getvalue(),
                "details": [
                    {"test": str(f[0]), "issue": "FAILURE", "traceback": f[1]} for f in result.failures
                ] + [
                    {"test": str(e[0]), "issue": "ERROR", "traceback": e[1]} for e in result.errors
                ]
            }
            print(json.dumps(output))
            return

        elif action == "get_business":
            res = api.get_business(biz_id)
        elif action == "update_business":
            res = api.update_business(biz_id, data)
        elif action == "authenticate":
            res = api.authenticate_user(data.get("email", ""), data.get("password", ""))
        elif action == "list_users":
            res = api.list_users(biz_id)
        elif action == "list_services":
            res = api.list_services(biz_id, active_only=data.get("active_only", False))
        elif action == "create_service":
            res = api.create_service(biz_id, data)
        elif action == "update_service":
            res = api.update_service(data.get("id"), data)
        elif action == "delete_service":
            res = api.delete_service(data.get("id"))
        elif action == "list_staff":
            res = api.list_staff(biz_id)
        elif action == "create_staff":
            res = api.create_staff(biz_id, data)
        elif action == "update_staff":
            res = api.update_staff(data.get("id"), data)
        elif action == "search_slots":
            res = api.search_slots(biz_id, data.get("service_id"), data.get("date"), data.get("staff_id"))
        elif action == "list_appointments":
            res = api.list_appointments(biz_id, status=data.get("status"), staff_id=data.get("staff_id"), date_str=data.get("date"))
        elif action == "get_appointment":
            res = api.get_appointment(data.get("id"))
        elif action == "book_appointment":
            res = api.book_appointment(biz_id, data)
        elif action == "reschedule_appointment":
            res = api.reschedule_appointment(data.get("id"), data.get("new_start_time"), data.get("reason", ""))
        elif action == "cancel_appointment":
            res = api.cancel_appointment(data.get("id"), data.get("reason", ""))
        elif action == "update_appointment_status":
            res = api.update_appointment_status(data.get("id"), data.get("status"), data.get("internal_notes"))
        elif action == "list_blackouts":
            res = api.list_blackouts(biz_id)
        elif action == "create_blackout":
            res = api.create_blackout(biz_id, data)
        elif action == "delete_blackout":
            res = api.delete_blackout(data.get("id"))
        elif action == "list_notifications":
            res = api.list_notifications(biz_id)
        elif action == "get_analytics":
            res = api.get_analytics(biz_id)
        elif action == "list_customers":
            res = api.list_customers(biz_id)
        else:
            res = {"error": f"Unknown action '{action}'"}

        print(json.dumps(res))
    except Exception as e:
        print(json.dumps({"error": f"Internal python exception: {str(e)}"}))
        sys.exit(1)


if __name__ == "__main__":
    main()
