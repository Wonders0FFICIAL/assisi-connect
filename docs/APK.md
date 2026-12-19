# Build an installable Android app (APK)

An APK is a normal Android app file. You can send it to the principal and teachers, they tap it, and Assisi Connect installs with its own icon, like any app. No Expo Go, no computer. It is built by **EAS Build**, Expo's build service, which has a free plan.

The app inside the APK talks to the live server (`https://assisi.jrofficial.org`). That address is set in `eas.json`, so you do not need a `.env` file for the build.

## One time setup (about 10 minutes)

In VS Code's terminal (Git Bash) in `C:\Dev\assisi-connect`:

1. Make a free account at https://expo.dev/signup.
2. Install the tool: `npm install -g eas-cli`
3. Sign in: `eas login` (use the Expo account from step 1).
4. Link the project: `eas init`. Say yes when it offers to create the project. It adds a project id to `app.json`. Commit that change on a new branch and merge it like any other.

## Build the APK

```bash
eas build -p android --profile preview
```

- The first time it asks **Generate a new Android Keystore?** Answer **Yes**. EAS keeps the signing key for you. Do not lose access to your Expo account, because every later update must be signed with the same key.
- The build runs on Expo's servers. On the free plan it waits in a queue, so it can take from about 15 minutes to over an hour.
- When it finishes it prints a link and a QR code. Open that link on the phone, download the `.apk`, and tap it. Android asks to allow installs from this source once. Say yes.
- To hand it to others: send the build link, or download the `.apk` from the build page and share the file (WhatsApp, Drive, email).

## Updating the app later

Run the same command again. The version number goes up by itself (`autoIncrement`), and the new APK installs over the old one with no data lost.

## Before a demo

- The free Render server sleeps after 15 minutes. Open `https://assisi.jrofficial.org` on any device a minute before you start, so the first screen is not slow.
- Parents sign in with admission number, mobile number and a code. While the SMS service is not set up, the code appears in Render: open your service, then **Logs**, and read the 6 digits. The sample family belongs to the mobile number you set as `SEED_PARENT_PHONE` (children April, admission `7089`, and Hazel, admission `6140P`).
- Create teacher logins in the admin portal (**Staff**, then **Create login**) before the demo, and sign in once on the phone to choose a password.

## Limits and later steps

- The free plan allows a limited number of builds each month and queues them behind paying users. Check https://expo.dev/pricing for the current numbers.
- An APK is for handing out directly. For Google Play you build an `.aab` with `eas build -p android --profile production` and need a Google Play developer account (a one time fee). The Apple App Store needs an Apple developer account (yearly fee).
- Android may show a "unknown app" warning when installing from a link. That is normal for apps outside the Play Store.

## About the bottom navigation bar

The app hides Android's system navigation bar so the screen is clean. Swipe up from the bottom edge to bring it back for a moment. The code is one line in `app/_layout.tsx`: `<NavigationBar hidden />`. (Older guides use `setBehaviorAsync`. That function was removed in Expo SDK 58, which this app uses.)
