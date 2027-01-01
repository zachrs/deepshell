# Maintainer: Zachary Su <contact@datasiqn.com>
pkgname=deepshell-git
_pkgname=deepshell
pkgver=r6.a9f1e21
pkgrel=1
pkgdesc="An aesthetic shell for Hyprland"
arch=('any')
url="https://github.com/zachrs/$_pkgname"
license=('GPL-3.0-or-later')
depends=(
  # official
  'bluez'
  'networkmanager'
  'hyprland'
  'wireplumber'
  'dart-sass'
  'libadwaita'
  'hyprsunset'

  # aur
  'libcava'
  'aylurs-gtk-shell-git'
  'libastal-meta'
)
makedepends=(
  'git'
)
optdepends=(
  'uwsm: launch applications using uwsm'
)
provides=("${_pkgname}")
conflicts=("${_pkgname}")
source=("git+${url}.git")
sha256sums=('SKIP')

pkgver() {
  cd "$srcdir/$_pkgname"
  printf "r%s.%s" "$(git rev-list --count HEAD)" "$(git rev-parse --short=7 HEAD)"
}

build() {
  cd "$srcdir/$_pkgname"
  ags bundle app.ts "$_pkgname"
}

package() {
  cd "$srcdir/$_pkgname"
  install -Dm755 "$_pkgname" "$pkgdir/usr/bin/$_pkgname"
  install -Dm644 "$_pkgname.service" "$pkgdir/usr/lib/systemd/user/$_pkgname.service"
}
