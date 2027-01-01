import XCTest

final class DUNativeSmokeTests: XCTestCase {
    /// The app gives a request 60 seconds, because an idle server has to start first.
    private let answer: TimeInterval = 75

    override func setUp() {
        super.setUp()
        continueAfterFailure = false
        XCUIDevice.shared.orientation = .portrait
    }

    /// XCTest waits up to 60 seconds, before and after each key or swipe, for the app to report that its
    /// animations ended. A new simulator can lose that report as the keyboard opens. Every later step then
    /// waits in full: one check took 33 minutes, and the job ran out of time. After one such wait, stop
    /// waiting so long. Each check runs in its own process, so the next one starts with the normal limit.
    private func step(_ action: () -> Void) {
        let began = Date()
        action()
        guard Date().timeIntervalSince(began) >= 60,
              let symbol = dlsym(UnsafeMutableRawPointer(bitPattern: -2), "_XCTSetApplicationStateTimeout") else { return }
        typealias SetLimit = @convention(c) (Double) -> Void
        unsafeBitCast(symbol, to: SetLimit.self)(5)
        print("The app did not report that its animations ended. Later steps wait 5 seconds for it, not 60.")
    }

    private func type(_ value: String, into field: XCUIElement) {
        for character in value { step { field.typeText(String(character)) } }
    }

    /// The keyboard has its own short scroll view, which can come before the page.
    private func page(in app: XCUIApplication) -> XCUIElement {
        let minimum = app.frame.height / 3
        return app.scrollViews.allElementsBoundByAccessibilityElement
            .first { $0.exists && $0.frame.height > minimum } ?? app
    }

    /// The blur library holds an animation open to set the strength of its blur, and XCTest waits a minute for that
    /// before every step. These arguments are the library's own switch for test tools: same blur, no animation.
    private func installedApp() -> XCUIApplication {
        let app = XCUIApplication(bundleIdentifier: "com.diasporaunlocked.app")
        app.launchArguments = ["-detoxServer", "none", "-detoxSessionId", "none"]
        return app
    }

    /// The page scrolls behind the glass tab bar, where a tap would open a tab and not press the control.
    private func isReachable(_ element: XCUIElement, in app: XCUIApplication) -> Bool {
        guard element.isHittable else { return false }
        let tab = app.buttons["Home, tab, 1 of 5"]
        return !tab.exists || element.frame.midY < tab.frame.minY
    }

    private func scrollTo(_ element: XCUIElement, in app: XCUIApplication, timeout: TimeInterval = 24) {
        let deadline = Date().addingTimeInterval(timeout)
        while !isReachable(element, in: app) && Date() < deadline {
            let surface = page(in: app)
            if element.exists && element.frame.maxY < app.frame.midY {
                step { surface.swipeDown(velocity: .slow) }
            } else {
                step { surface.swipeUp(velocity: .slow) }
            }
            if element.waitForExistence(timeout: 1), isReachable(element, in: app) { return }
        }
        XCTAssertTrue(isReachable(element, in: app), "Expected action did not become reachable: \(element.debugDescription)")
    }

    private func finishEntry(_ value: String, in field: XCUIElement, app: XCUIApplication) {
        scrollTo(field, in: app)
        field.tap()
        type(value, into: field)
        XCTAssertEqual(field.value as? String, value)
        let done = app.buttons.matching(NSPredicate(format: "label ==[c] %@", "done")).firstMatch
        if done.waitForExistence(timeout: 2), done.isHittable {
            done.tap()
        } else {
            field.typeText("\n")
        }
        _ = app.keyboards.firstMatch.waitForNonExistence(timeout: 5)
    }

    /// Public labels only. Text fields are left out because they can hold credentials.
    private func visibleLabels(in app: XCUIApplication) -> String {
        let texts = app.staticTexts.allElementsBoundByIndex.prefix(20).map { $0.label }
        let buttons = app.buttons.allElementsBoundByIndex.prefix(20).map { $0.label }
        return "Visible text: \(texts). Buttons: \(buttons). Keyboard open: \(app.keyboards.count > 0)"
    }

    private func openTravel(in app: XCUIApplication) {
        app.launch()
        XCTAssertTrue(app.staticTexts["Plan your next trip home"].waitForExistence(timeout: 60))
        let flights = app.buttons["Search flights"]
        scrollTo(flights, in: app)
        flights.tap()
        XCTAssertTrue(app.buttons["Stays"].waitForExistence(timeout: 20))
    }

    func testOpenTravelFromHome() {
        let app = installedApp()
        app.launch()
        XCTAssertTrue(app.staticTexts["Plan your next trip home"].waitForExistence(timeout: 60))
        attach("Home")
        let flights = app.buttons["Search flights"]
        scrollTo(flights, in: app)
        flights.tap()
        XCTAssertTrue(app.buttons["Stays"].waitForExistence(timeout: 20))
        XCTAssertTrue(app.staticTexts["Choose your departure and destination airports."].waitForExistence(timeout: 10))
        attach("Travel")
    }

    func testOpenProductFromHome() {
        let app = installedApp()
        app.launch()
        let browse = app.buttons["Browse Zimbabwean products"]
        XCTAssertTrue(app.staticTexts["Plan your next trip home"].waitForExistence(timeout: 60))
        scrollTo(browse, in: app); browse.tap()
        XCTAssertTrue(app.textFields["Search products"].waitForExistence(timeout: 20))
        let product = app.buttons.matching(NSPredicate(format: "label BEGINSWITH %@", "View details for ")).firstMatch
        XCTAssertTrue(product.waitForExistence(timeout: answer), "Catalogue did not return a product")
        scrollTo(product, in: app)
        let name = String(product.label.dropFirst("View details for ".count))
        product.tap()
        XCTAssertTrue(app.staticTexts[name].waitForExistence(timeout: answer))
        let price = app.staticTexts.matching(NSPredicate(format: "label BEGINSWITH %@", "Indicative price:")).firstMatch
        XCTAssertTrue(price.waitForExistence(timeout: 20))
        attach("Product")
    }

    func testDirectFlightHandoff() {
        let app = installedApp()
        openTravel(in: app)
        // Round trips have no single-booking flights on some dates. One-way trips do.
        let oneWay = app.buttons["One way"]
        scrollTo(oneWay, in: app)
        oneWay.tap()
        let search = app.buttons["Search Kiwi.com"]
        scrollTo(search, in: app)
        search.tap()
        let check = app.buttons.matching(NSPredicate(format: "label == %@", "Check current provider details")).firstMatch
        scrollTo(check, in: app, timeout: answer)
        check.tap()
        let direct = app.buttons["Continue to Kiwi.com"]
        scrollTo(direct, in: app, timeout: answer)
        direct.tap()
        let safari = XCUIApplication(bundleIdentifier: "com.apple.mobilesafari")
        // A busy Mac has taken more than 20 seconds to open Safari, and nearly 25 more to read its page.
        XCTAssertTrue(safari.wait(for: .runningForeground, timeout: 60), "Direct action did not foreground Safari")
        let url = safari.descendants(matching: .any).matching(NSPredicate(format: "label CONTAINS[c] %@ OR value CONTAINS[c] %@", "kiwi.com", "kiwi.com")).firstMatch
        XCTAssertTrue(url.waitForExistence(timeout: 60), "Safari did not expose the Kiwi destination")
    }

    func testMissingResetLinkOpensRecoveryForm() {
        let app = installedApp()
        app.launch()
        app.open(URL(string: "diasporaunlocked://reset-password?next=%2Ftravel%2Fstays")!)
        let request = app.buttons["Request a new reset link"]
        XCTAssertTrue(request.waitForExistence(timeout: 30))
        request.tap()
        XCTAssertTrue(app.buttons["Send reset instructions"].waitForExistence(timeout: 20))
        XCTAssertTrue(app.textFields["Email address"].exists)
    }

    func testRejectedSignInCanRetry() {
        let app = installedApp()
        app.launch()
        app.open(URL(string: "diasporaunlocked://login")!)
        XCTAssertTrue(app.staticTexts["Welcome back"].waitForExistence(timeout: 30))
        let email = app.textFields["Email address"], password = app.secureTextFields["Password"]
        XCTAssertTrue(email.waitForExistence(timeout: 20)); email.tap()
        let address = "qa-\(UUID().uuidString.prefix(8).lowercased())@example.test"
        type(address, into: email)
        XCTAssertEqual(email.value as? String, address, "Complete email must be present before submitting")
        password.tap()
        type("FixtureOnly123!", into: password)
        let signIn = app.buttons["Sign in"]
        scrollTo(signIn, in: app); signIn.tap()
        let rejection = app.staticTexts.matching(NSPredicate(format: "label CONTAINS[c] %@", "Invalid email or password")).firstMatch
        XCTAssertTrue(rejection.waitForExistence(timeout: answer), "First sign-in showed no rejection. \(visibleLabels(in: app))")
        XCTAssertEqual(email.value as? String, address)
        scrollTo(signIn, in: app); signIn.tap()
        XCTAssertTrue(rejection.waitForExistence(timeout: answer), "Second sign-in showed no rejection. \(visibleLabels(in: app))")
    }

    func testCareLookupForFamilyInZimbabwe() {
        let app = installedApp()
        app.launch()
        let care = app.buttons["Find funeral cover providers"]
        XCTAssertTrue(app.staticTexts["Plan your next trip home"].waitForExistence(timeout: 60))
        scrollTo(care, in: app); care.tap()
        let funeral = app.buttons["How can I cover funeral costs for a relative in Zimbabwe?"]
        XCTAssertTrue(funeral.waitForExistence(timeout: 20)); funeral.tap()
        for (label, code, country) in [("Where do you live?", "DE", "Germany"), ("Where does the person you want to cover live?", "ZW", "Zimbabwe")] {
            let field = app.textFields[label]
            finishEntry(code, in: field, app: app)
            let chooseCountry = app.buttons[country]
            scrollTo(chooseCountry, in: app); chooseCountry.tap()
        }
        let provider = app.buttons["Read the cash funeral plan at ZB"]
        // The page is too short to scroll until both choices bring up the providers.
        XCTAssertTrue(provider.waitForExistence(timeout: 60), "Choosing both countries showed no provider. \(visibleLabels(in: app))")
        scrollTo(provider, in: app)
        XCTAssertTrue(provider.isEnabled)
    }

    func testSearchForFamilyStay() {
        let app = installedApp()
        app.launch()
        XCTAssertTrue(app.staticTexts["Plan your next trip home"].waitForExistence(timeout: 60))
        let stays = app.buttons["Find a stay"]
        scrollTo(stays, in: app); stays.tap()
        XCTAssertTrue(app.staticTexts["Choose the city or area where you want to stay."].waitForExistence(timeout: 20))
        let nationality = app.textFields["Guest nationality (country)"]
        finishEntry("Germany", in: nationality, app: app)
        let party = app.buttons["Edit travellers and currency"]
        scrollTo(party, in: app); party.tap()
        let adult = app.buttons["Add an adult"]
        scrollTo(adult, in: app); adult.tap()
        let child = app.buttons["Add a child"]
        scrollTo(child, in: app); child.tap()
        let age = app.textFields["Child 1 age (0–17)"]
        finishEntry("6", in: age, app: app)
        let search = app.buttons["Search Pilot"]
        scrollTo(search, in: app); search.tap()
        let failureReasons = [
            "Could not complete the supplier search. Keep your trip details and try again later.": "supplier search failed",
            "The request timed out. Please try again.": "request timed out",
            "Could not connect. Check your connection and try again.": "connection failed",
            "The travel response was invalid. Please try again.": "response did not match the travel contract",
            "Enter each child’s age from 0 to 17.": "child age was not accepted",
            "Enter the guest's nationality as a country name, such as Zimbabwe or South Africa, or its two-letter code.": "nationality was not accepted",
        ]
        let validOutcomes = [
            "Check current provider details",
            "No options were returned for this search. Try different dates or locations.",
        ]
        let result = app.descendants(matching: .any).matching(NSPredicate(
            format: "label IN %@", validOutcomes + failureReasons.keys.sorted()
        )).firstMatch
        scrollTo(result, in: app, timeout: answer)
        if let reason = failureReasons[result.label] {
            XCTFail("Family stay search reported that the \(reason)")
        }
    }

    func testPlannerExampleAndBusinessGuideBookmark() {
        let app = installedApp()
        app.launch()
        app.open(URL(string: "diasporaunlocked://onesa")!)
        let example = app.buttons["Plan three days in Victoria Falls"]
        XCTAssertTrue(example.waitForExistence(timeout: 25)); example.tap()
        XCTAssertTrue(app.buttons["Open trip planner"].waitForExistence(timeout: 20))
        app.open(URL(string: "diasporaunlocked://business-guides/farming")!)
        XCTAssertTrue(app.buttons["Open farming and food production guide"].waitForExistence(timeout: 20))
        XCTAssertTrue(app.staticTexts["Farming and food production guide"].exists)
    }

    private func attach(_ name: String) {
        let attachment = XCTAttachment(screenshot: XCUIScreen.main.screenshot())
        attachment.name = "DU-" + name
        attachment.lifetime = .keepAlways
        add(attachment)
    }
}
