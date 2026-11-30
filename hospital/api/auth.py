from rest_framework.authentication import SessionAuthentication


class SessionAuthentication401(SessionAuthentication):
    """
    Same session + CSRF authentication Django already uses, but unauthenticated
    requests get a proper 401 (instead of DRF's default 403) so the Next.js
    frontend can tell "not logged in" apart from "not allowed".
    """

    def authenticate_header(self, request):
        return 'Session realm="api"'


def role_of(user):
    """
    Mirrors hospital.views.loginfun:
        user_type '1' -> reception, '2' -> doctor, anything else -> pharmacy
    """
    user_type = str(user.user_type)
    if user_type == '1':
        return 'reception'
    if user_type == '2':
        return 'doctor'
    return 'pharmacy'
