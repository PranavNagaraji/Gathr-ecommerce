// Served at /robots.txt. Public marketing/auth pages are crawlable; signed-in areas and APIs are not.
export default function robots() {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/customer/", "/merchant/", "/carrier/", "/admin/", "/api/", "/profile", "/blocked", "/auth-callback", "/sso-callback"],
      },
    ],
  };
}
