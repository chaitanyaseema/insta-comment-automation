# Instagram Reel comment automation

This repository now includes `instagram_comment_automation.json`. The Docker image imports it into n8n when Railway starts the service.

## What the workflow does

- Reel 01 + `guide` sends the Reel 01 link by private reply and posts a public reply.
- Reel 02 + `checklist` sends the Reel 02 link by private reply and posts a public reply.
- Other reel/keyword combinations are ignored.
- Your own comments are ignored.
- Meta retries are deduplicated for 30 days.
- The Meta GET verification request and POST comment webhook are both included.

## Railway variables

Set these in the Railway service Variables tab. Never commit the values to GitHub.

```text
META_VERIFY_TOKEN=make-a-long-random-value
META_CONFIG_UI_TOKEN=make-another-long-random-value
META_PAGE_ACCESS_TOKEN=your-page-access-token
META_IG_USER_ID=your-instagram-business-account-id
META_API_VERSION=v23.0
```

`META_PAGE_ACCESS_TOKEN` is the only secret used to call Meta. The configuration page intentionally does not ask for or display it.

## Configure Reel 01 and Reel 02

After Railway gives the service a public HTTPS domain, open:

```text
https://YOUR-RAILWAY-DOMAIN/webhook/instagram-config?token=YOUR-META_CONFIG_UI_TOKEN
```

Enter the real media ID and link for each Reel. The demo keywords are already `guide` and `checklist`, but you can change them there without editing the workflow JSON.

The simple dashboard is the Railway root URL:

```text
https://YOUR-RAILWAY-DOMAIN/?token=YOUR-META_CONFIG_UI_TOKEN
```

Do not open `/workflow/instagramCommentAutomation` for normal setup. That URL is the n8n workflow editor. The dashboard embeds only the small Reel settings form.

The saved values are kept in n8n workflow data. Attach a Railway volume at `/home/node/.n8n` before using the UI so the values survive restarts.

## Meta webhook values

Use this callback URL in Meta:

```text
https://YOUR-RAILWAY-DOMAIN/webhook/instagram-comment
```

Use exactly the same value as `META_VERIFY_TOKEN` in the Verify Token field. Subscribe to the Instagram `comments` webhook field.

## First deployment step

Open the n8n editor once at `/workflow/instagramCommentAutomation`, sign in, and click Publish/Activate. The settings dashboard will work after the workflow is active. A persistent Railway volume at `/home/node/.n8n` preserves this state on later restarts.

## Important security note

The config page is protected by `META_CONFIG_UI_TOKEN`, but it is still an admin page. Keep the URL private and use a long random token. The current workflow does not yet verify Meta's `X-Hub-Signature-256`; add that hardening before treating this as a high-volume production system.
