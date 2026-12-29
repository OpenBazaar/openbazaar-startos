ARCHES := x86 arm
# overrides to s9pk.mk must precede the include statement
# The PR check runs this target, so the passphrase parser test runs there too.
TS_CHECK := npx tsc --noEmit && node --test startos/utils.test.mjs
include node_modules/@start9labs/start-sdk/s9pk.mk
