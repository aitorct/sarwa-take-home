# Sourced by the hooks: switches to the Node version pinned in .nvmrc, which pnpm needs, because
# hooks don't run in the interactive shell where `nvm use` was run.
export NVM_DIR="${NVM_DIR:-$HOME/.nvm}"
if [ -s "$NVM_DIR/nvm.sh" ]; then
  . "$NVM_DIR/nvm.sh"
  nvm use --silent >/dev/null 2>&1
fi
