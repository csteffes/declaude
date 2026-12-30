"""Optional Chromium smoke test. Run with a site server on 127.0.0.1:4173."""
import os
import shutil

from playwright.sync_api import sync_playwright

SITE = os.environ.get("SITE", "http://127.0.0.1:4173") + "/activity/"
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which("chromium"))
    page = browser.new_page()
    page.set_default_timeout(5000)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))

    def visit(suffix="", check="#views a"):
        page.goto(SITE + suffix)
        page.wait_for_selector(check)

    def choose(key, val):
        page.select_option('[name="' + key + '"]', val)

    def fits():
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), page.url

    visit()
    assert page.locator(".entry").count() == 20
    page.click(".pages a:last-child")
    assert "page=2" in page.url
    page.go_back()
    assert "page=" not in page.url
    choose("category", "business-formations")
    choose("country", "FR")
    assert page.locator(".entry").count() == 1
    assert "Anthropic France" in page.inner_text(".entry")
    page.click(".copy summary")
    page.click(".event-meta a")
    page.wait_for_selector(".entry details[open]")
    assert "record=" in page.url
    page.go_back()
    assert "country=FR" in page.url
    page.click(".results-bar a")
    choose("category", "politics")
    page.click("#more")
    choose("currency", "USD")
    page.fill('[name="min"]', "1000000")
    page.fill('[name="q"]', "Amodei")
    assert page.locator(".entry").count() == 1
    page.reload()
    page.wait_for_selector(".entry")
    assert "Public First" in page.inner_text(".entry")
    assert page.locator("#extra").is_visible()
    page.click(".copy h2 a")
    assert "stakeholder=dario-amodei" in page.url
    page.go_back()
    assert "q=Amodei" in page.url
    visit("?view=stakeholders")
    choose("kind", "person")
    page.fill('[name="q"]', "Chris Olah")
    page.click(".person")
    assert "Christopher Olah" == page.inner_text("h1")
    assert "Research pending" in page.inner_text(".empty")
    visit("?stakeholder=eric-schmidt")
    page.click("#views a:last-child")
    assert "scope=related" in page.url
    assert "NPR" in page.inner_text("#results")
    assert "The Schmidt Family Foundation" in page.inner_text("#results")
    page.get_by_text("Annual totals", exact=True).click()
    assert "The Schmidt Family Foundation" in page.inner_text("tbody")
    assert "NPR" not in page.inner_text("tbody")
    page.click("#views a:nth-child(2)")
    assert "NPR" not in page.inner_text("#results")
    visit("?q=Eric+Schmidt")
    assert "NPR" in page.inner_text("#results")
    visit("?category=nonprofits&q=NPR")
    assert page.locator(".entry.media").count() >= 1
    visit("?q=Topos+Institute&from=2024-12-06&to=2024-12-06")
    assert page.locator(".entry").count() == 2
    visit("?from=2026-01-01&to=2025-01-01")
    assert "Check" in page.inner_text(".empty")
    visit("?q=%3Cimg%20src%3Dx%20onerror%3Dalert%281%29%3E")
    assert page.locator("#main img").count() == 0
    visit("?stakeholder=__proto__", "h1")
    assert "unavailable" in page.inner_text("h1")
    for width in (320, 390, 601, 701, 810, 1024, 1440):
        page.set_viewport_size(dict(width=width, height=900))
        visit()
        page.click("#more")
        fits()
        page.click("#views a:last-child")
        fits()
        visit("?stakeholder=eric-schmidt")
        page.get_by_text("Annual totals", exact=True).click()
        fits()
        visit("methodology/", ".method")
        fits()
    page.set_viewport_size(dict(width=375, height=812))
    page.goto(SITE + "../")
    page.click(".nav-toggle")
    page.click('#site-nav a[href="/activity/"]')
    page.wait_for_selector(".entry")
    page.click(".nav-toggle")
    page.keyboard.press("Escape")
    assert page.locator(".nav-toggle").get_attribute("aria-expanded") == "false"
    page.route("**/exports/activity.json", lambda route: route.fulfill(status=500))
    visit("", '[role="alert"]')
    assert "Try again" in page.inner_text("#results")
    assert not errors, errors
    browser.close()
    print("Activity navigation, search, attribution, filters, responsive layout and error checks passed")
