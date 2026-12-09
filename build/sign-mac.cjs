// Signs the Mac app after packaging. With STUDYHUB_SIGN_IDENTITY set (a certificate in the keychain)
// it uses that, so macOS remembers the app's Music/Spotify permission across updates.
// Without one it signs ad-hoc, which Apple Silicon needs for the app to open at all.
const { execFileSync } = require('child_process')
const path = require('path')

exports.default = async function (ctx) {
  if (ctx.electronPlatformName !== 'darwin' || process.platform !== 'darwin') return
  if (/-(x64|arm64)-temp$/.test(ctx.appOutDir)) return // universal: sign only the merged app
  const app = path.join(ctx.appOutDir, `${ctx.packager.appInfo.productFilename}.app`)
  const id = process.env.STUDYHUB_SIGN_IDENTITY || '-'
  console.log(`  • Study Hub signing (${id === '-' ? 'ad-hoc' : id})`)
  execFileSync('codesign', ['--force', '--deep', '--timestamp=none', '--identifier', 'com.studyhub.app', '--sign', id, app], { stdio: 'inherit' })
  execFileSync('codesign', ['--verify', '--deep', '--strict', app], { stdio: 'inherit' })
}
