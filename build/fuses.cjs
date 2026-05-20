// electron-builder afterPack hook: flip Electron Fuses on the packaged
// binary to permanently disable powerful runtime escape hatches.
//
// Why this matters: without these fuses, an attacker who lands `suikcalc.exe`
// somewhere on a target machine can re-invoke it as a Node interpreter
// (ELECTRON_RUN_AS_NODE) or attach a debugger (--inspect) and run arbitrary
// code with the binary's identity. Fuses bake "no" into the binary itself
// — they can't be re-enabled by setting an env var.
//
// All flipped values are baked at package time. Re-run `npm run package`
// after any change here to update the shipped binary.

const path = require('node:path');
const { flipFuses, FuseVersion, FuseV1Options } = require('@electron/fuses');

const EXT_FOR_PLATFORM = {
  win32: '.exe',
  linux: '',
  darwin: '.app',
};

module.exports = async function afterPack(context) {
  const ext = EXT_FOR_PLATFORM[context.electronPlatformName] ?? '';
  const productName = context.packager.appInfo.productFilename;
  const target = path.join(context.appOutDir, `${productName}${ext}`);

  await flipFuses(target, {
    version: FuseVersion.V1,

    // Disable `ELECTRON_RUN_AS_NODE=1 suikcalc.exe foo.js` — without this,
    // a planted .exe is a fully-armed Node interpreter on the victim's box.
    [FuseV1Options.RunAsNode]: false,

    // Encrypt cookies at rest with an OS-bound key. We don't use cookies
    // today but enabling it future-proofs against accidental session leaks.
    [FuseV1Options.EnableCookieEncryption]: true,

    // Block NODE_OPTIONS injection. Without this, NODE_OPTIONS in the
    // user's environment can change V8 flags or preload modules in our app.
    [FuseV1Options.EnableNodeOptionsEnvironmentVariable]: false,

    // Block --inspect / --inspect-brk on the main process. Without this,
    // someone with local access can attach a debugger and inject code.
    [FuseV1Options.EnableNodeCliInspectArguments]: false,
  });

  console.log(`✓ fuses flipped on ${path.relative(process.cwd(), target)}`);
};
