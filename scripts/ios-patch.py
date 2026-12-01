# Patch du projet iOS généré par Capacitor : masque les barres de défilement natives du WKWebView.
import re
import sys

f = sys.argv[1]
s = open(f).read()
code = """
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.3) {
            if let vc = self.window?.rootViewController as? CAPBridgeViewController, let sv = vc.webView?.scrollView {
                sv.showsVerticalScrollIndicator = false
                sv.showsHorizontalScrollIndicator = false
            }
        }
"""
if 'showsVerticalScrollIndicator' not in s:
    s, n = re.subn(r'(didFinishLaunchingWithOptions[^{]*\{)', lambda m: m.group(1) + code, s, count=1)
    if not n:
        print('AppDelegate : point d\'insertion introuvable, rien modifié')
        sys.exit(0)
    if 'import Capacitor' not in s:
        s = s.replace('import UIKit', 'import UIKit\nimport Capacitor', 1)
open(f, 'w').write(s)
print('AppDelegate patché')
