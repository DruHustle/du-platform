import XCTest

final class InstalledVisitorTests: XCTestCase {
    /// The blur library holds an animation open to set the strength of its blur, and XCTest waits a minute for that
    /// before every step. These arguments are the library's own switch for test tools: same blur, no animation.
    private func installedApp() -> XCUIApplication {
        let app = XCUIApplication(bundleIdentifier: "com.diasporaunlocked.app")
        app.launchArguments = ["-detoxServer", "none", "-detoxSessionId", "none"]
        return app
    }

    /// The page scrolls behind the glass tab bar and behind the keyboard, where a tap would press those and not the control.
    private func isReachable(_ element: XCUIElement, in app: XCUIApplication) -> Bool {
        guard element.isHittable else { return false }
        let keyboard = app.keyboards.firstMatch
        // The row of suggested words is above the keyboard's own frame.
        if keyboard.exists { return element.frame.maxY < keyboard.frame.minY - 60 }
        let tab = app.buttons["Home, tab, 1 of 5"]
        return !tab.exists || element.frame.midY < tab.frame.minY
    }

    private func reveal(_ element: XCUIElement, in app: XCUIApplication) {
        let deadline = Date().addingTimeInterval(25)
        while !isReachable(element, in: app) && Date() < deadline {
            // A fast swipe can carry the control past the small space above the keyboard.
            app.swipeUp(velocity: app.keyboards.firstMatch.exists ? .slow : .default)
        }
        XCTAssertTrue(isReachable(element, in: app), "Expected form control was not reachable")
    }

    private func fill(_ field: XCUIElement, with value: String, in app: XCUIApplication) {
        reveal(field, in: app)
        field.tap()
        for character in value { field.typeText(String(character)) }
        XCTAssertEqual(field.value as? String, value)
    }

    func testAlertAndSupportReceipt() {
        continueAfterFailure = false
        let app = installedApp()
        // The first start on a new simulator is far slower than later ones, so let it finish. Then the link starts the app.
        app.launch()
        XCTAssertTrue(app.staticTexts["Plan your next trip home"].waitForExistence(timeout: 120), app.debugDescription)
        app.terminate()
        app.open(URL(string: "diasporaunlocked://shop/product/qa-visitor-product")!)
        XCTAssertTrue(app.staticTexts["Installed QA product"].waitForExistence(timeout: 60), app.debugDescription)
        fill(app.textFields["Email address"], with: "visitor-alert@example.test", in: app)
        // Typing from a test hides the simulator's keyboard, and the next tap brings it back, over the button.
        // Tap beside the field first. Then the keyboard is closed, or open where `reveal` can see it.
        app.staticTexts["Product availability alert"].firstMatch.tap()
        _ = app.keyboards.firstMatch.waitForNonExistence(timeout: 5)
        let alert = app.buttons["Email me when available"]
        reveal(alert, in: app)
        alert.tap()
        let inbox = app.staticTexts["If confirmation is needed, we’ll email you a link. Check your inbox and spam folder."]
        XCTAssertTrue(inbox.waitForExistence(timeout: 20))

        app.terminate()
        app.launch()
        XCTAssertTrue(app.staticTexts["Plan your next trip home"].waitForExistence(timeout: 45))
        let contact = app.buttons["Contact us"]
        reveal(contact, in: app)
        contact.tap()
        XCTAssertTrue(app.staticTexts["Contact and help"].waitForExistence(timeout: 20))
        fill(app.textFields["Full name"], with: "QA Visitor", in: app)
        fill(app.textFields["Email address"], with: "visitor-support@example.test", in: app)
        fill(app.textFields["Subject"], with: "Installed QA", in: app)
        fill(app.textViews["Message"], with: "Please confirm receipt of this test support message.", in: app)
        let done = app.buttons["Done editing"]
        XCTAssertTrue(done.waitForExistence(timeout: 10))
        done.tap()
        let submit = app.buttons["Send message"]
        reveal(submit, in: app)
        submit.tap()
        let prefix = "Your message was received. Reference: "
        let receipt = app.staticTexts.matching(NSPredicate(format: "label BEGINSWITH %@", prefix)).firstMatch
        XCTAssertTrue(receipt.waitForExistence(timeout: 20))
        let reference = String(receipt.label.dropFirst(prefix.count))
        XCTAssertNotNil(UUID(uuidString: reference))
        // Host verifier reads this XCTest attachment and compares it to the captured acknowledgement.
        let attachment = XCTAttachment(string: reference)
        attachment.name = "installed-support-id"
        attachment.lifetime = .keepAlways
        add(attachment)
    }
}
