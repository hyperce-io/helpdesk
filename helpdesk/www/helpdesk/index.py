from contextlib import suppress

import frappe
from frappe import _
from frappe.integrations.frappe_providers.frappecloud_billing import is_fc_site
from frappe.utils import get_system_timezone
from frappe.utils.jinja_globals import is_rtl
from frappe.utils.telemetry import capture

from helpdesk.api.setup import is_setup_pending
from helpdesk.helpdesk.doctype.hd_settings.helpers import get_customer_home_page
from helpdesk.integrations import frappe_cloud
from helpdesk.utils import get_agent_name, is_agent

no_cache = 1


def get_context(context):
    frappe.db.commit()  # nosemgrep
    context.boot = get_boot()
    redirect_customer_home(context.boot)

    # telemetry
    if frappe.session.user != "Guest":
        capture("active_site", "helpdesk")
    return context


def redirect_customer_home(boot):
    """Customer roles keep `/helpdesk` as their home, so a user who is also an
    agent lands on the desk. Everyone else goes on to the portal from here, unless
    an installed app's `helpdesk_boot` hook sets `not_authorized`: the desk then
    shows its Not authorized page instead."""
    # as `has_desk_access` in api/auth.py
    if (
        frappe.session.user == "Guest"
        or is_agent()
        or "System Manager" in frappe.get_roles()
        or boot.get("not_authorized")
    ):
        return
    # Deep links stay with the desk router, which sends customers to the same page on the portal
    if frappe.request.path.rstrip("/") not in ("", "/helpdesk"):
        return
    frappe.local.flags.redirect_location = get_customer_home_page()
    # 302: the target follows HD Settings and the user's roles, so browsers must not cache it
    raise frappe.Redirect(302)


@frappe.whitelist(methods=["POST"], allow_guest=True)  # nosemgrep
def get_context_for_dev():
    """The helpdesk app's boot data, for the frontend dev server.
    Session user, agent, site, formats, timezone, CSRF token and installed apps.
    Developer mode only."""
    if not frappe.conf.developer_mode:
        frappe.throw(_("This method is only meant for developer mode"))
    return get_boot()


def get_boot():
    boot = frappe._dict(
        {
            "default_route": get_default_route(),
            "customer_home_page": get_customer_home_page(),
            "site_name": frappe.local.site,
            "read_only_mode": frappe.flags.read_only,
            "csrf_token": frappe.sessions.get_csrf_token(),
            "setup_complete": frappe.is_setup_complete(),
            "setup_pending": is_setup_pending(),
            "is_fc_site": is_fc_site(),
            "session_user": frappe.session.user,
            "agent": get_agent_name(),
            "date_format": frappe.get_system_settings("date_format"),
            "time_format": frappe.get_system_settings("time_format"),
            "default_country": frappe.db.get_default("country"),
            "timezone": {
                "system": get_system_timezone(),
                "user": frappe.db.get_value("User", frappe.session.user, "time_zone")
                or get_system_timezone(),
            },
            "lang": frappe.local.lang,
            "dir": "rtl" if is_rtl() else "ltr",
            "apps": frappe.get_installed_apps(),
            "cloud_settings": frappe_cloud.get_boot_context(),
        }
    )
    boot.update(get_boot_extensions(boot))
    return boot


def get_boot_extensions(boot: dict) -> dict:
    """Extra boot keys from installed apps, through the `helpdesk_boot` hook: a list of
    dotted paths, each called with no arguments and returning a dict (e.g. `theme_css`,
    `brand_overrides`). A key Helpdesk already sets is never replaced, and a failing hook
    is logged and skipped, so the page always loads."""
    extensions = {}
    for method in frappe.get_hooks("helpdesk_boot"):
        try:
            extensions.update(frappe.get_attr(method)() or {})
        except Exception:
            with suppress(Exception):
                frappe.log_error(title=f"helpdesk_boot hook failed: {method}")
    return {key: value for key, value in extensions.items() if key not in boot}


def get_default_route():
    return "/helpdesk"
