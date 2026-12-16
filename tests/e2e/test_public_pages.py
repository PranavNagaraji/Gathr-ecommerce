"""End-to-end browser tests (Playwright + local Chrome) for the public, signed-out experience.

Signed-in flows (cart, checkout, merchant/carrier dashboards) need a real Clerk session and are
covered by the manual test pass documented in docs/TESTING.md.
"""

import re

import pytest
from playwright.sync_api import Page, expect

PUBLIC_PAGES = ["/", "/about", "/sign-in", "/sign-up", "/admin/login"]


@pytest.fixture
def console_errors(page: Page):
    errors = []
    page.on("pageerror", lambda exc: errors.append(str(exc)))
    return errors


@pytest.mark.parametrize("path", PUBLIC_PAGES)
def test_public_page_loads_without_script_errors(page: Page, web_url, console_errors, path):
    resp = page.goto(web_url + path, wait_until="domcontentloaded")
    assert resp and resp.ok, f"{path} returned {resp.status if resp else 'no response'}"
    page.wait_for_load_state("load")
    assert console_errors == [], f"uncaught errors on {path}: {console_errors}"


def test_navbar_shows_brandmark_and_home_link(page: Page, web_url):
    page.goto(web_url + "/about")
    home = page.get_by_role("link", name=re.compile("home", re.I)).first
    expect(home).to_be_visible()
    # The Nautilus Spiral G mark is an inline SVG (decorative, hidden from screen readers)
    mark = page.locator('nav svg[viewBox="28 28 200 200"]').first
    expect(mark).to_have_attribute("aria-hidden", "true")
    assert mark.locator("path").count() == 2


def test_favicon_and_logo_assets_are_served(page: Page, web_url):
    for path, ctype in [("/icon.png", "image/png"), ("/logo.png", "image/png"), ("/logo.svg", "image/svg+xml")]:
        r = page.request.get(web_url + path)
        assert r.ok and r.headers["content-type"].startswith(ctype), path


def test_robots_txt_hides_private_areas(page: Page, web_url):
    """Regression: robots.txt used to redirect to /sign-in because the auth middleware intercepted it."""
    r = page.request.get(web_url + "/robots.txt", max_redirects=0)
    assert r.status == 200
    body = r.text()
    for private in ["/customer/", "/merchant/", "/carrier/", "/admin/"]:
        assert f"Disallow: {private}" in body


@pytest.mark.parametrize("scheme,expect_dark", [("dark", True), ("light", False)])
def test_theme_follows_os_preference_without_flash(browser, web_url, scheme, expect_dark):
    """With no saved choice, the pre-paint script applies the OS colour scheme before React loads."""
    ctx = browser.new_context(color_scheme=scheme)
    page = ctx.new_page()
    page.goto(web_url + "/about", wait_until="commit")
    page.wait_for_selector("html")
    is_dark = page.evaluate("document.documentElement.classList.contains('dark')")
    assert is_dark is expect_dark
    ctx.close()


def test_saved_theme_overrides_os_preference(browser, web_url):
    ctx = browser.new_context(color_scheme="light")
    ctx.add_init_script("localStorage.setItem('theme', 'dark')")
    page = ctx.new_page()
    page.goto(web_url + "/about")
    assert page.evaluate("document.documentElement.classList.contains('dark')")
    ctx.close()


@pytest.mark.parametrize("path", ["/customer/dashboard", "/merchant/dashboard", "/carrier/dashboard"])
def test_role_areas_redirect_signed_out_users_to_sign_in(page: Page, web_url, path):
    page.goto(web_url + path)
    expect(page).to_have_url(re.compile(r"/sign-in"))


def test_admin_login_rejects_wrong_credentials(page: Page, web_url):
    page.goto(web_url + "/admin/login")
    page.get_by_label("Email").fill("someone@example.com")
    page.get_by_label("Password").fill("wrong-password")
    page.get_by_role("button", name="Sign in").click()
    # Filter out Next's (empty) route announcer, which also has role="alert"
    expect(page.get_by_role("alert").filter(has_text="Invalid credentials")).to_be_visible()
    expect(page).to_have_url(re.compile(r"/admin/login"))


def test_admin_login_does_not_reveal_credentials_in_placeholders(page: Page, web_url):
    page.goto(web_url + "/admin/login")
    placeholders = page.locator("input").evaluate_all("els => els.map(e => e.placeholder)")
    assert not any("@" in p or "123" in p for p in placeholders), placeholders


def test_mobile_menu_opens_and_closes_with_escape(browser, web_url):
    ctx = browser.new_context(viewport={"width": 375, "height": 812})
    page = ctx.new_page()
    page.goto(web_url + "/about")
    toggle = page.get_by_role("button", name=re.compile("menu", re.I)).first
    toggle.click()
    expect(toggle).to_have_attribute("aria-expanded", "true")
    page.keyboard.press("Escape")
    expect(toggle).to_have_attribute("aria-expanded", "false")
    ctx.close()


def test_page_has_one_h1_and_a_language(page: Page, web_url):
    page.goto(web_url + "/about")
    assert page.locator("h1").count() == 1
    assert page.evaluate("document.documentElement.lang") in ("en", "hi", "te", "ta")
