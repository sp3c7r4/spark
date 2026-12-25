# welcome-screen Specification

## Purpose

Defines the Welcome screen: the first screen after the splash for a signed-out user.

## ADDED Requirements

### Requirement: Welcome content
The Welcome screen SHALL show the Spark wordmark at the top left, the headline "Say it. Check it. It's paid." over two lines, the line "Pay by chat, voice or photo. No money moves until you approve.", and two buttons stacked at the bottom: "Create account" and "Log in". Behind the text it SHALL show a repeating pattern of the feature icons as a faint background, a large hero bolt in the upper half, and six smaller coloured icons floating around the hero.

#### Scenario: First view
- **WHEN** a signed-out user reaches Welcome from the splash
- **THEN** the wordmark, headline, promise line and both buttons are visible without scrolling on a 390 by 844 point screen

#### Scenario: Small screen
- **WHEN** the screen is shorter than 844 points
- **THEN** the hero and floating icons scale down so they do not cover the headline or buttons

### Requirement: Navigation
"Create account" SHALL open the sign-up flow at its first screen. "Log in" SHALL open the Log in screen. Welcome SHALL NOT be reachable once the user is signed in.

#### Scenario: Create account
- **WHEN** the user taps Create account
- **THEN** the phone number screen opens

#### Scenario: Log in
- **WHEN** the user taps Log in
- **THEN** the Log in screen opens

#### Scenario: Back from Log in
- **WHEN** the user goes back from Log in
- **THEN** Welcome is shown again, not the splash

### Requirement: Themes
Welcome SHALL follow the chosen theme. Light uses the soft page background, a dark wordmark and the light pattern. Dark uses the dark page background, a white wordmark and the dark pattern. The bolt in the wordmark and the Create account button SHALL be the accent yellow in both. The floating icons SHALL use their own brighter colour set in dark so they stay visible.

#### Scenario: Dark theme
- **WHEN** the theme is dark
- **THEN** the page is `#0B0B0C`, the headline is light, the Log in button is the dark soft fill and the pattern is the dark pattern

#### Scenario: Theme changes while open
- **WHEN** the device switches between light and dark while Welcome is open in System mode
- **THEN** the screen updates without a restart

### Requirement: Floating motion
The hero and each floating icon SHALL drift up and down by 6 points over 5 seconds, easing in and out and reversing, forever, each starting at a different point in its cycle so they do not move together. The motion SHALL NOT run when the device reduce-motion setting is on, and the screen SHALL then be still.

#### Scenario: Staggered start
- **WHEN** Welcome opens
- **THEN** the six icons are at different heights, not all at the same point

#### Scenario: Reduce motion
- **WHEN** reduce motion is on
- **THEN** nothing on Welcome moves and every element sits at its resting position

### Requirement: Accessibility
The wordmark SHALL be announced as "Spark". The hero, the floating icons and the background pattern SHALL be hidden from assistive technology. Both buttons SHALL be announced with their label and as buttons, and be at least 56 points tall. Text SHALL meet 4.5 to 1 contrast on its background in both themes, including the Log in button label on its fill.

#### Scenario: Screen reader
- **WHEN** a screen reader reads Welcome
- **THEN** it announces Spark, the headline, the promise line, then Create account and Log in as buttons, and nothing from the decoration

### Requirement: Failure to load images
If the hero or the pattern image fails to load, Welcome SHALL still show its text and buttons and stay usable.

#### Scenario: Missing image
- **WHEN** an image does not load
- **THEN** the headline and both buttons are still shown and work
