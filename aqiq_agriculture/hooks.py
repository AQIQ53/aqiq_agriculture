app_name = "aqiq_agriculture"
app_title = "Aqiq Agriculture"
app_publisher = "Aqiq"
app_description = "Agriculture"
app_email = "info@aqiq.net"
app_license = "mit"

# Apps
# ------------------

# required_apps = []

# Each item in the list will be shown as an app in the apps page
# add_to_apps_screen = [
# 	{
# 		"name": "aqiq_agriculture",
# 		"logo": "/assets/aqiq_agriculture/logo.png",
# 		"title": "Aqiq Agriculture",
# 		"route": "/aqiq_agriculture",
# 		"has_permission": "aqiq_agriculture.api.permission.has_app_permission"
# 	}
# ]

# Includes in <head>
# ------------------

# include js, css files in header of desk.html
# app_include_css = "/assets/aqiq_agriculture/css/aqiq_agriculture.css"
# app_include_js = "/assets/aqiq_agriculture/js/aqiq_agriculture.js"

# include js, css files in header of web template
# web_include_css = "/assets/aqiq_agriculture/css/aqiq_agriculture.css"
# web_include_js = "/assets/aqiq_agriculture/js/aqiq_agriculture.js"

# include custom scss in every website theme (without file extension ".scss")
# website_theme_scss = "aqiq_agriculture/public/scss/website"

# include js, css files in header of web form
# webform_include_js = {"doctype": "public/js/doctype.js"}
# webform_include_css = {"doctype": "public/css/doctype.css"}

# include js in page
# page_js = {"page" : "public/js/file.js"}

# include js in doctype views
doctype_js = {
    "Stock Entry" : "public/js/stock_entry.js"
}
# doctype_list_js = {"doctype" : "public/js/doctype_list.js"}
# doctype_tree_js = {"doctype" : "public/js/doctype_tree.js"}
# doctype_calendar_js = {"doctype" : "public/js/doctype_calendar.js"}

# Svg Icons
# ------------------
# include app icons in desk
# app_include_icons = "aqiq_agriculture/public/icons.svg"

# Home Pages
# ----------

# application home page (will override Website Settings)
# home_page = "login"

# website user home page (by Role)
# role_home_page = {
# 	"Role": "home_page"
# }

# Generators
# ----------

# automatically create page for each record of this doctype
# website_generators = ["Web Page"]

# Jinja
# ----------

# add methods and filters to jinja environment
# jinja = {
# 	"methods": "aqiq_agriculture.utils.jinja_methods",
# 	"filters": "aqiq_agriculture.utils.jinja_filters"
# }

# Installation
# ------------

# before_install = "aqiq_agriculture.install.before_install"
# after_install = "aqiq_agriculture.install.after_install"

# Uninstallation
# ------------

# before_uninstall = "aqiq_agriculture.uninstall.before_uninstall"
# after_uninstall = "aqiq_agriculture.uninstall.after_uninstall"

# Integration Setup
# ------------------
# To set up dependencies/integrations with other apps
# Name of the app being installed is passed as an argument

# before_app_install = "aqiq_agriculture.utils.before_app_install"
# after_app_install = "aqiq_agriculture.utils.after_app_install"

# Integration Cleanup
# -------------------
# To clean up dependencies/integrations with other apps
# Name of the app being uninstalled is passed as an argument

# before_app_uninstall = "aqiq_agriculture.utils.before_app_uninstall"
# after_app_uninstall = "aqiq_agriculture.utils.after_app_uninstall"

# Desk Notifications
# ------------------
# See frappe.core.notifications.get_notification_config

# notification_config = "aqiq_agriculture.notifications.get_notification_config"

# Permissions
# -----------
# Permissions evaluated in scripted ways

# permission_query_conditions = {
# 	"Event": "frappe.desk.doctype.event.event.get_permission_query_conditions",
# }
#
# has_permission = {
# 	"Event": "frappe.desk.doctype.event.event.has_permission",
# }

# DocType Class
# ---------------
# Override standard doctype classes

# override_doctype_class = {
# 	"ToDo": "custom_app.overrides.CustomToDo"
# }

# Document Events
# ---------------
# Hook on document methods and events

doc_events = {
	"Stock Entry": {
		"validate": "aqiq_agriculture.stock_entry_custom.stock_entry_validate",
	}
}

# Scheduled Tasks
# ---------------

# scheduler_events = {
# 	"all": [
# 		"aqiq_agriculture.tasks.all"
# 	],
# 	"daily": [
# 		"aqiq_agriculture.tasks.daily"
# 	],
# 	"hourly": [
# 		"aqiq_agriculture.tasks.hourly"
# 	],
# 	"weekly": [
# 		"aqiq_agriculture.tasks.weekly"
# 	],
# 	"monthly": [
# 		"aqiq_agriculture.tasks.monthly"
# 	],
# }

# Testing
# -------

# before_tests = "aqiq_agriculture.install.before_tests"

# Overriding Methods
# ------------------------------
#
# override_whitelisted_methods = {
# 	"frappe.desk.doctype.event.event.get_events": "aqiq_agriculture.event.get_events"
# }
#
# each overriding function accepts a `data` argument;
# generated from the base implementation of the doctype dashboard,
# along with any modifications made in other Frappe apps
# override_doctype_dashboards = {
# 	"Task": "aqiq_agriculture.task.get_dashboard_data"
# }

# exempt linked doctypes from being automatically cancelled
#
# auto_cancel_exempted_doctypes = ["Auto Repeat"]

# Ignore links to specified DocTypes when deleting documents
# -----------------------------------------------------------

# ignore_links_on_delete = ["Communication", "ToDo"]

# Request Events
# ----------------
# before_request = ["aqiq_agriculture.utils.before_request"]
# after_request = ["aqiq_agriculture.utils.after_request"]

# Job Events
# ----------
# before_job = ["aqiq_agriculture.utils.before_job"]
# after_job = ["aqiq_agriculture.utils.after_job"]

# User Data Protection
# --------------------

# user_data_fields = [
# 	{
# 		"doctype": "{doctype_1}",
# 		"filter_by": "{filter_by}",
# 		"redact_fields": ["{field_1}", "{field_2}"],
# 		"partial": 1,
# 	},
# 	{
# 		"doctype": "{doctype_2}",
# 		"filter_by": "{filter_by}",
# 		"partial": 1,
# 	},
# 	{
# 		"doctype": "{doctype_3}",
# 		"strict": False,
# 	},
# 	{
# 		"doctype": "{doctype_4}"
# 	}
# ]

# Authentication and authorization
# --------------------------------

# auth_hooks = [
# 	"aqiq_agriculture.auth.validate"
# ]

# Automatically update python controller files with type annotations for this app.
# export_python_type_annotations = True

# default_log_clearing_doctypes = {
# 	"Logging DocType Name": 30  # days to retain logs
# }

