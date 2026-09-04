"""Admin dashboard summary routes."""
from flask import Blueprint
from sqlalchemy import func
from models import Category, Enquiry, Product, Supplier, db
from utils import admin_required, success_response, error_response

dashboard_bp = Blueprint('admin_dashboard', __name__, url_prefix='/admin/dashboard')


@dashboard_bp.route('/stats', methods=['GET'])
@admin_required
def get_dashboard_stats():
    """Return dashboard counts in one authenticated request."""
    try:
        enquiry_counts = dict(
            db.session.query(Enquiry.status, func.count(Enquiry.id))
            .group_by(Enquiry.status)
            .all()
        )
        return success_response({
            'total_products': Product.query.filter_by(active=True).count(),
            'total_suppliers': Supplier.query.count(),
            'total_categories': Category.query.count(),
            'enquiries': {
                'submitted': enquiry_counts.get('submitted', 0),
                'in_review': enquiry_counts.get('in_review', 0),
                'replied': enquiry_counts.get('replied', 0),
                'closed': enquiry_counts.get('closed', 0),
            },
        })
    except Exception as error:
        return error_response(str(error), 500)
