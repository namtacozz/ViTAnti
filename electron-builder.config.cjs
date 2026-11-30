const arch = process.env.AGM_NSIS_ARCH || 'x64';

if (arch !== 'x64' && arch !== 'arm64') {
  throw new Error('AGM_NSIS_ARCH must be x64 or arm64');
}

module.exports = {
  appId: 'com.namtacozz.vitanti',
  productName: 'ViTAnti',
  copyright: 'Copyright © @namtacozz',
  directories: {
    output: process.env.AGM_NSIS_OUTPUT || `out/make/nsis/${arch}`,
  },
  win: {
    target: 'nsis',
    executableName: 'vitanti',
    icon: 'images/icon.ico',
  },
  nsis: {
    oneClick: false,
    allowToChangeInstallationDirectory: true,
    perMachine: false,
    allowElevation: true,
    createDesktopShortcut: 'always',
    createStartMenuShortcut: true,
    shortcutName: 'ViTAnti',
    menuCategory: false,
    installerIcon: 'images/icon.ico',
    uninstallerIcon: 'images/icon.ico',
    installerHeaderIcon: 'images/icon.ico',
    installerLanguages: ['en_US', 'vi_VN'],
    displayLanguageSelector: true,
    deleteAppDataOnUninstall: false,
    artifactName: `ViTAnti-Setup-\${version}-win32-${arch}.exe`,
  },
  publish: [
    {
      provider: 'github',
      owner: 'namtacozz',
      repo: 'ViTAnti',
    },
  ],
};
