FROM n8nio/n8n:2.20.9

USER root
RUN mkdir -p /tmp/n8n-workflows && chown -R node:node /tmp/n8n-workflows
USER node

# Copy the Instagram workflow into the container
COPY --chown=node:node n8n/instagram_comment_automation.json /tmp/n8n-workflows/instagram_comment_automation.json
COPY --chown=node:node server.js /app/server.js
COPY --chown=node:node public/index.html /app/public/index.html

# Expose default n8n port
EXPOSE 5678

# Bypass default entrypoint to avoid "sh not found" error in n8n's entrypoint script
ENTRYPOINT []

# Start n8n in the background, import the workflow, and keep running
CMD ["/bin/sh", "-c", "set -e; export N8N_PORT=5678 N8N_PROTOCOL=http N8N_LISTEN_ADDRESS=127.0.0.1; if [ ! -f /home/node/.n8n/.instagram-workflow-imported ]; then n8n import:workflow --input=/tmp/n8n-workflows/instagram_comment_automation.json; n8n publish:workflow --id=instagramCommentAutomation; touch /home/node/.n8n/.instagram-workflow-imported; fi; n8n start & node /app/server.js"]
