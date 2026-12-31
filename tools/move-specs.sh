#!/bin/bash
# نقل ملفات المواصفات إلى specs/<CODE>/ وأرشفة الملفات القديمة في archive/
# شغّله من جذر المستودع. آمن لو اشتغل أكتر من مرة.
set -e
mkdir -p "archive"
mkdir -p "specs/SBC"
mkdir -p "specs/AASHTO"
mkdir -p "specs/ACI"
mkdir -p "specs/ASTM"
mkdir -p "specs/BS"
mkdir -p "specs/OTHER"
if [ -e "ASTM C173-C173M-16-Mo.elkasaby.pdf" ] && [ ! -e "specs/ASTM/ASTM C173-C173M-16-Mo.elkasaby.pdf" ]; then git mv "ASTM C173-C173M-16-Mo.elkasaby.pdf" "specs/ASTM/ASTM C173-C173M-16-Mo.elkasaby.pdf"; fi
if [ -e "ASTM C231-C231M-17a-Mo.elkasaby.pdf" ] && [ ! -e "specs/ASTM/ASTM C231-C231M-17a-Mo.elkasaby.pdf" ]; then git mv "ASTM C231-C231M-17a-Mo.elkasaby.pdf" "specs/ASTM/ASTM C231-C231M-17a-Mo.elkasaby.pdf"; fi
if [ -e "ASTM C805-Mo.elkasaby.pdf" ] && [ ! -e "specs/ASTM/ASTM C805-Mo.elkasaby.pdf" ]; then git mv "ASTM C805-Mo.elkasaby.pdf" "specs/ASTM/ASTM C805-Mo.elkasaby.pdf"; fi
if [ -e "BS 7263-1-1990.Mo.elkasaby.pdf" ] && [ ! -e "specs/BS/BS 7263-1-1990.Mo.elkasaby.pdf" ]; then git mv "BS 7263-1-1990.Mo.elkasaby.pdf" "specs/BS/BS 7263-1-1990.Mo.elkasaby.pdf"; fi
if [ -e "ASTM_C109-Mo.elkasaby.pdf" ] && [ ! -e "specs/ASTM/ASTM_C109-Mo.elkasaby.pdf" ]; then git mv "ASTM_C109-Mo.elkasaby.pdf" "specs/ASTM/ASTM_C109-Mo.elkasaby.pdf"; fi
if [ -e "ASTM_D4541-Mo.elkasaby.pdf" ] && [ ! -e "specs/ASTM/ASTM_D4541-Mo.elkasaby.pdf" ]; then git mv "ASTM_D4541-Mo.elkasaby.pdf" "specs/ASTM/ASTM_D4541-Mo.elkasaby.pdf"; fi
if [ -e "ASTM D2488- Mo.elkasaby.pdf" ] && [ ! -e "specs/ASTM/ASTM D2488- Mo.elkasaby.pdf" ]; then git mv "ASTM D2488- Mo.elkasaby.pdf" "specs/ASTM/ASTM D2488- Mo.elkasaby.pdf"; fi
if [ -e "ASTM D4429-Mo.elkasaby.pdf" ] && [ ! -e "specs/ASTM/ASTM D4429-Mo.elkasaby.pdf" ]; then git mv "ASTM D4429-Mo.elkasaby.pdf" "specs/ASTM/ASTM D4429-Mo.elkasaby.pdf"; fi
if [ -e "AASHTO M 145.Mo.elkasaby.pdf" ] && [ ! -e "specs/AASHTO/AASHTO M 145.Mo.elkasaby.pdf" ]; then git mv "AASHTO M 145.Mo.elkasaby.pdf" "specs/AASHTO/AASHTO M 145.Mo.elkasaby.pdf"; fi
if [ -e "ASTM D2487-17(2025).Mo.elkasaby.pdf" ] && [ ! -e "specs/ASTM/ASTM D2487-17(2025).Mo.elkasaby.pdf" ]; then git mv "ASTM D2487-17(2025).Mo.elkasaby.pdf" "specs/ASTM/ASTM D2487-17(2025).Mo.elkasaby.pdf"; fi
if [ -e "ASTM C597 - Mo.elkasaby.pdf" ] && [ ! -e "specs/ASTM/ASTM C597 - Mo.elkasaby.pdf" ]; then git mv "ASTM C597 - Mo.elkasaby.pdf" "specs/ASTM/ASTM C597 - Mo.elkasaby.pdf"; fi
if [ -e "ASTM D3080 - Mo.elkasaby.pdf" ] && [ ! -e "specs/ASTM/ASTM D3080 - Mo.elkasaby.pdf" ]; then git mv "ASTM D3080 - Mo.elkasaby.pdf" "specs/ASTM/ASTM D3080 - Mo.elkasaby.pdf"; fi
if [ -e "ASTM D7012 - Mo.elkasaby.pdf" ] && [ ! -e "specs/ASTM/ASTM D7012 - Mo.elkasaby.pdf" ]; then git mv "ASTM D7012 - Mo.elkasaby.pdf" "specs/ASTM/ASTM D7012 - Mo.elkasaby.pdf"; fi
if [ -e "ASTM C230 - Mo.elkasaby.pdf" ] && [ ! -e "specs/ASTM/ASTM C230 - Mo.elkasaby.pdf" ]; then git mv "ASTM C230 - Mo.elkasaby.pdf" "specs/ASTM/ASTM C230 - Mo.elkasaby.pdf"; fi
if [ -e "ASTM D4718 -Mo.elkasaby.pdf" ] && [ ! -e "specs/ASTM/ASTM D4718 -Mo.elkasaby.pdf" ]; then git mv "ASTM D4718 -Mo.elkasaby.pdf" "specs/ASTM/ASTM D4718 -Mo.elkasaby.pdf"; fi
if [ -e "ASTEM C989 - Mo.elkasaby.pdf" ] && [ ! -e "specs/ASTM/ASTEM C989 - Mo.elkasaby.pdf" ]; then git mv "ASTEM C989 - Mo.elkasaby.pdf" "specs/ASTM/ASTEM C989 - Mo.elkasaby.pdf"; fi
if [ -e "ASTEM C1202- Mo.elkasaby.pdf" ] && [ ! -e "specs/ASTM/ASTEM C1202- Mo.elkasaby.pdf" ]; then git mv "ASTEM C1202- Mo.elkasaby.pdf" "specs/ASTM/ASTEM C1202- Mo.elkasaby.pdf"; fi
if [ -e "ASTM C1240 - Mo.elkasaby.pdf" ] && [ ! -e "specs/ASTM/ASTM C1240 - Mo.elkasaby.pdf" ]; then git mv "ASTM C1240 - Mo.elkasaby.pdf" "specs/ASTM/ASTM C1240 - Mo.elkasaby.pdf"; fi
if [ -e "ASTM C618.Mo.elkasaby.pdf" ] && [ ! -e "specs/ASTM/ASTM C618.Mo.elkasaby.pdf" ]; then git mv "ASTM C618.Mo.elkasaby.pdf" "specs/ASTM/ASTM C618.Mo.elkasaby.pdf"; fi
if [ -e "ASTEM C143-Mo.elkasaby.pdf" ] && [ ! -e "specs/ASTM/ASTEM C143-Mo.elkasaby.pdf" ]; then git mv "ASTEM C143-Mo.elkasaby.pdf" "specs/ASTM/ASTEM C143-Mo.elkasaby.pdf"; fi
if [ -e "ASTEM D4944-Mo.elkasaby.pdf" ] && [ ! -e "specs/ASTM/ASTEM D4944-Mo.elkasaby.pdf" ]; then git mv "ASTEM D4944-Mo.elkasaby.pdf" "specs/ASTM/ASTEM D4944-Mo.elkasaby.pdf"; fi
if [ -e "ASTM D4959-Mo.elkasaby.pdf" ] && [ ! -e "specs/ASTM/ASTM D4959-Mo.elkasaby.pdf" ]; then git mv "ASTM D4959-Mo.elkasaby.pdf" "specs/ASTM/ASTM D4959-Mo.elkasaby.pdf"; fi
if [ -e "ASTEM D1556-Mo.elkasaby.pdf" ] && [ ! -e "specs/ASTM/ASTEM D1556-Mo.elkasaby.pdf" ]; then git mv "ASTEM D1556-Mo.elkasaby.pdf" "specs/ASTM/ASTEM D1556-Mo.elkasaby.pdf"; fi
if [ -e "ASTM C1064.Mo.elkasaby.pdf" ] && [ ! -e "specs/ASTM/ASTM C1064.Mo.elkasaby.pdf" ]; then git mv "ASTM C1064.Mo.elkasaby.pdf" "specs/ASTM/ASTM C1064.Mo.elkasaby.pdf"; fi
if [ -e "ASTM C138.Mo.elkasaby.pdf" ] && [ ! -e "specs/ASTM/ASTM C138.Mo.elkasaby.pdf" ]; then git mv "ASTM C138.Mo.elkasaby.pdf" "specs/ASTM/ASTM C138.Mo.elkasaby.pdf"; fi
if [ -e "BS EN 12390-3.Mo.elkasaby.pdf" ] && [ ! -e "specs/BS/BS EN 12390-3.Mo.elkasaby.pdf" ]; then git mv "BS EN 12390-3.Mo.elkasaby.pdf" "specs/BS/BS EN 12390-3.Mo.elkasaby.pdf"; fi
if [ -e "ASTM C128.Mo.elkasaby.pdf" ] && [ ! -e "specs/ASTM/ASTM C128.Mo.elkasaby.pdf" ]; then git mv "ASTM C128.Mo.elkasaby.pdf" "specs/ASTM/ASTM C128.Mo.elkasaby.pdf"; fi
if [ -e "ASTM C270.Mo.elkasaby.pdf" ] && [ ! -e "specs/ASTM/ASTM C270.Mo.elkasaby.pdf" ]; then git mv "ASTM C270.Mo.elkasaby.pdf" "specs/ASTM/ASTM C270.Mo.elkasaby.pdf"; fi
if [ -e "ASTM D6927.Mo.elkasaby.pdf" ] && [ ! -e "specs/ASTM/ASTM D6927.Mo.elkasaby.pdf" ]; then git mv "ASTM D6927.Mo.elkasaby.pdf" "specs/ASTM/ASTM D6927.Mo.elkasaby.pdf"; fi
if [ -e "ASTM C31.Mo.elkasaby.pdf" ] && [ ! -e "specs/ASTM/ASTM C31.Mo.elkasaby.pdf" ]; then git mv "ASTM C31.Mo.elkasaby.pdf" "specs/ASTM/ASTM C31.Mo.elkasaby.pdf"; fi
if [ -e "ASTM C172.Mo.elkasaby.pdf" ] && [ ! -e "specs/ASTM/ASTM C172.Mo.elkasaby.pdf" ]; then git mv "ASTM C172.Mo.elkasaby.pdf" "specs/ASTM/ASTM C172.Mo.elkasaby.pdf"; fi
if [ -e "ASTM D1140.Mo.elkasaby.pdf" ] && [ ! -e "specs/ASTM/ASTM D1140.Mo.elkasaby.pdf" ]; then git mv "ASTM D1140.Mo.elkasaby.pdf" "specs/ASTM/ASTM D1140.Mo.elkasaby.pdf"; fi
if [ -e "ASTM D3282.Mo.elkasaby.pdf" ] && [ ! -e "specs/ASTM/ASTM D3282.Mo.elkasaby.pdf" ]; then git mv "ASTM D3282.Mo.elkasaby.pdf" "specs/ASTM/ASTM D3282.Mo.elkasaby.pdf"; fi
if [ -e "ASTM C29.Mo.elkasaby.pdf" ] && [ ! -e "specs/ASTM/ASTM C29.Mo.elkasaby.pdf" ]; then git mv "ASTM C29.Mo.elkasaby.pdf" "specs/ASTM/ASTM C29.Mo.elkasaby.pdf"; fi
if [ -e "BS EN 12390-8-2009.Mo.elkasaby.pdf" ] && [ ! -e "specs/BS/BS EN 12390-8-2009.Mo.elkasaby.pdf" ]; then git mv "BS EN 12390-8-2009.Mo.elkasaby.pdf" "specs/BS/BS EN 12390-8-2009.Mo.elkasaby.pdf"; fi
if [ -e "ASTM.C511.Mo.elkasaby.pdf" ] && [ ! -e "specs/ASTM/ASTM.C511.Mo.elkasaby.pdf" ]; then git mv "ASTM.C511.Mo.elkasaby.pdf" "specs/ASTM/ASTM.C511.Mo.elkasaby.pdf"; fi
if [ -e "ASTM C117.Mo.elkasaby.pdf" ] && [ ! -e "specs/ASTM/ASTM C117.Mo.elkasaby.pdf" ]; then git mv "ASTM C117.Mo.elkasaby.pdf" "specs/ASTM/ASTM C117.Mo.elkasaby.pdf"; fi
if [ -e "ASTM D2419.Mo.elkkasaby.pdf" ] && [ ! -e "specs/ASTM/ASTM D2419.Mo.elkkasaby.pdf" ]; then git mv "ASTM D2419.Mo.elkkasaby.pdf" "specs/ASTM/ASTM D2419.Mo.elkkasaby.pdf"; fi
if [ -e "ASTM C494.Mo.elkasaby.pdf" ] && [ ! -e "specs/ASTM/ASTM C494.Mo.elkasaby.pdf" ]; then git mv "ASTM C494.Mo.elkasaby.pdf" "specs/ASTM/ASTM C494.Mo.elkasaby.pdf"; fi
if [ -e "ASTM C150.Mo.elkasaby.pdf" ] && [ ! -e "specs/ASTM/ASTM C150.Mo.elkasaby.pdf" ]; then git mv "ASTM C150.Mo.elkasaby.pdf" "specs/ASTM/ASTM C150.Mo.elkasaby.pdf"; fi
if [ -e "ASTM D1883-Mo.elkasaby.pdf" ] && [ ! -e "specs/ASTM/ASTM D1883-Mo.elkasaby.pdf" ]; then git mv "ASTM D1883-Mo.elkasaby.pdf" "specs/ASTM/ASTM D1883-Mo.elkasaby.pdf"; fi
if [ -e "ASTM C913.Mo.elkasaby.pdf" ] && [ ! -e "specs/ASTM/ASTM C913.Mo.elkasaby.pdf" ]; then git mv "ASTM C913.Mo.elkasaby.pdf" "specs/ASTM/ASTM C913.Mo.elkasaby.pdf"; fi
if [ -e "ASTM C142-Mo.elkasaby.pdf" ] && [ ! -e "specs/ASTM/ASTM C142-Mo.elkasaby.pdf" ]; then git mv "ASTM C142-Mo.elkasaby.pdf" "specs/ASTM/ASTM C142-Mo.elkasaby.pdf"; fi
if [ -e "31-ACI 211.1-22-Mo.elkasaby.pdf" ] && [ ! -e "specs/ACI/31-ACI 211.1-22-Mo.elkasaby.pdf" ]; then git mv "31-ACI 211.1-22-Mo.elkasaby.pdf" "specs/ACI/31-ACI 211.1-22-Mo.elkasaby.pdf"; fi
if [ -e "تصميم خلطة خرسانة ACI211.pdf" ] && [ ! -e "specs/ACI/تصميم خلطة خرسانة ACI211.pdf" ]; then git mv "تصميم خلطة خرسانة ACI211.pdf" "specs/ACI/تصميم خلطة خرسانة ACI211.pdf"; fi
if [ -e "ASTM D1195.Mo.elkasaby.pdf" ] && [ ! -e "specs/ASTM/ASTM D1195.Mo.elkasaby.pdf" ]; then git mv "ASTM D1195.Mo.elkasaby.pdf" "specs/ASTM/ASTM D1195.Mo.elkasaby.pdf"; fi
if [ -e "ASTM D1196.Mo.elkasaby.pdf" ] && [ ! -e "specs/ASTM/ASTM D1196.Mo.elkasaby.pdf" ]; then git mv "ASTM D1196.Mo.elkasaby.pdf" "specs/ASTM/ASTM D1196.Mo.elkasaby.pdf"; fi
if [ -e "ASTM D854.Mo.elkasaby.pdf" ] && [ ! -e "specs/ASTM/ASTM D854.Mo.elkasaby.pdf" ]; then git mv "ASTM D854.Mo.elkasaby.pdf" "specs/ASTM/ASTM D854.Mo.elkasaby.pdf"; fi
if [ -e "ASTM D4318-mo.elkasaby.pdf" ] && [ ! -e "specs/ASTM/ASTM D4318-mo.elkasaby.pdf" ]; then git mv "ASTM D4318-mo.elkasaby.pdf" "specs/ASTM/ASTM D4318-mo.elkasaby.pdf"; fi
if [ -e "ASTM C94.Mo.elkasaby.pdf" ] && [ ! -e "specs/ASTM/ASTM C94.Mo.elkasaby.pdf" ]; then git mv "ASTM C94.Mo.elkasaby.pdf" "specs/ASTM/ASTM C94.Mo.elkasaby.pdf"; fi
if [ -e "DIN-18134-Mo.elkasaby.pdf" ] && [ ! -e "specs/OTHER/DIN-18134-Mo.elkasaby.pdf" ]; then git mv "DIN-18134-Mo.elkasaby.pdf" "specs/OTHER/DIN-18134-Mo.elkasaby.pdf"; fi
if [ -e "ASTM D6913-MO.elkasaby.pdf" ] && [ ! -e "specs/ASTM/ASTM D6913-MO.elkasaby.pdf" ]; then git mv "ASTM D6913-MO.elkasaby.pdf" "specs/ASTM/ASTM D6913-MO.elkasaby.pdf"; fi
if [ -e "ASTEM.C42-20.Mo.elkasaby.pdf" ] && [ ! -e "specs/ASTM/ASTEM.C42-20.Mo.elkasaby.pdf" ]; then git mv "ASTEM.C42-20.Mo.elkasaby.pdf" "specs/ASTM/ASTEM.C42-20.Mo.elkasaby.pdf"; fi
if [ -e "ACI 214R-11-Mo.elkasaby...pdf" ] && [ ! -e "specs/ACI/ACI 214R-11-Mo.elkasaby...pdf" ]; then git mv "ACI 214R-11-Mo.elkasaby...pdf" "specs/ACI/ACI 214R-11-Mo.elkasaby...pdf"; fi
if [ -e "C39 -23-Mo.elkasaby.pdf" ] && [ ! -e "specs/ASTM/C39 -23-Mo.elkasaby.pdf" ]; then git mv "C39 -23-Mo.elkasaby.pdf" "specs/ASTM/C39 -23-Mo.elkasaby.pdf"; fi
if [ -e "ASTEM C131- Mo.elkasaby.pdf" ] && [ ! -e "specs/ASTM/ASTEM C131- Mo.elkasaby.pdf" ]; then git mv "ASTEM C131- Mo.elkasaby.pdf" "specs/ASTM/ASTEM C131- Mo.elkasaby.pdf"; fi
if [ -e "ASTM C136-Mo.elkasaby.pdf" ] && [ ! -e "specs/ASTM/ASTM C136-Mo.elkasaby.pdf" ]; then git mv "ASTM C136-Mo.elkasaby.pdf" "specs/ASTM/ASTM C136-Mo.elkasaby.pdf"; fi
if [ -e "ASTM -C 127-Mo.elkasaby.pdf" ] && [ ! -e "specs/ASTM/ASTM -C 127-Mo.elkasaby.pdf" ]; then git mv "ASTM -C 127-Mo.elkasaby.pdf" "specs/ASTM/ASTM -C 127-Mo.elkasaby.pdf"; fi
if [ -e "C 702 - C 702M - Mo.elkasaby.pdf" ] && [ ! -e "specs/ASTM/C 702 - C 702M - Mo.elkasaby.pdf" ]; then git mv "C 702 - C 702M - Mo.elkasaby.pdf" "specs/ASTM/C 702 - C 702M - Mo.elkasaby.pdf"; fi
if [ -e "D75_D75M-19 -Mo.elkasaby.pdf" ] && [ ! -e "specs/ASTM/D75_D75M-19 -Mo.elkasaby.pdf" ]; then git mv "D75_D75M-19 -Mo.elkasaby.pdf" "specs/ASTM/D75_D75M-19 -Mo.elkasaby.pdf"; fi
if [ -e "C1231-Mo.elkasaby -مترجم.pdf" ] && [ ! -e "specs/ASTM/C1231-Mo.elkasaby -مترجم.pdf" ]; then git mv "C1231-Mo.elkasaby -مترجم.pdf" "specs/ASTM/C1231-Mo.elkasaby -مترجم.pdf"; fi
if [ -e "ASTM D1557 -12-Mo.elkasaby.pdf" ] && [ ! -e "specs/ASTM/ASTM D1557 -12-Mo.elkasaby.pdf" ]; then git mv "ASTM D1557 -12-Mo.elkasaby.pdf" "specs/ASTM/ASTM D1557 -12-Mo.elkasaby.pdf"; fi
if [ -e "ASTM D2216 -Mo.elkasaby.pdf" ] && [ ! -e "specs/ASTM/ASTM D2216 -Mo.elkasaby.pdf" ]; then git mv "ASTM D2216 -Mo.elkasaby.pdf" "specs/ASTM/ASTM D2216 -Mo.elkasaby.pdf"; fi
if [ -e "D 2041-19-Mo.elkasaby.pdf" ] && [ ! -e "specs/ASTM/D 2041-19-Mo.elkasaby.pdf" ]; then git mv "D 2041-19-Mo.elkasaby.pdf" "specs/ASTM/D 2041-19-Mo.elkasaby.pdf"; fi
if [ -e "D 6926 - 16-Mo.elkasaby.pdf" ] && [ ! -e "specs/ASTM/D 6926 - 16-Mo.elkasaby.pdf" ]; then git mv "D 6926 - 16-Mo.elkasaby.pdf" "specs/ASTM/D 6926 - 16-Mo.elkasaby.pdf"; fi
if [ -e "ASTEM D 2172-24-Mo.elkasaby.pdf" ] && [ ! -e "specs/ASTM/ASTEM D 2172-24-Mo.elkasaby.pdf" ]; then git mv "ASTEM D 2172-24-Mo.elkasaby.pdf" "specs/ASTM/ASTEM D 2172-24-Mo.elkasaby.pdf"; fi
if [ -e "ASTM D2726 - Mo.elkasaby..pdf" ] && [ ! -e "specs/ASTM/ASTM D2726 - Mo.elkasaby..pdf" ]; then git mv "ASTM D2726 - Mo.elkasaby..pdf" "specs/ASTM/ASTM D2726 - Mo.elkasaby..pdf"; fi
if [ -e "ASTM D-5444-24-Mo.elkasaby.pdf" ] && [ ! -e "specs/ASTM/ASTM D-5444-24-Mo.elkasaby.pdf" ]; then git mv "ASTM D-5444-24-Mo.elkasaby.pdf" "specs/ASTM/ASTM D-5444-24-Mo.elkasaby.pdf"; fi
if [ -e "C76-Mo.elkasaby.pdf" ] && [ ! -e "specs/ASTM/C76-Mo.elkasaby.pdf" ]; then git mv "C76-Mo.elkasaby.pdf" "specs/ASTM/C76-Mo.elkasaby.pdf"; fi
if [ -e "C478M -Mo.elkasaby.pdf" ] && [ ! -e "specs/ASTM/C478M -Mo.elkasaby.pdf" ]; then git mv "C478M -Mo.elkasaby.pdf" "specs/ASTM/C478M -Mo.elkasaby.pdf"; fi
if [ -e "ASTM C1433.Mo.elkasaby.pdf" ] && [ ! -e "specs/ASTM/ASTM C1433.Mo.elkasaby.pdf" ]; then git mv "ASTM C1433.Mo.elkasaby.pdf" "specs/ASTM/ASTM C1433.Mo.elkasaby.pdf"; fi
if [ -e "ASTM D2487-25.Mo.elkasaby.pdf" ] && [ ! -e "archive/ASTM D2487-25.Mo.elkasaby.pdf" ]; then git mv "ASTM D2487-25.Mo.elkasaby.pdf" "archive/ASTM D2487-25.Mo.elkasaby.pdf"; fi
if [ -e "database.json" ] && [ ! -e "archive/database.json" ]; then git mv "database.json" "archive/database.json"; fi
if [ -e "elkasaby-platform-full (1).zip" ] && [ ! -e "archive/elkasaby-platform-full (1).zip" ]; then git mv "elkasaby-platform-full (1).zip" "archive/elkasaby-platform-full (1).zip"; fi
# .gitkeep للفولدرات اللي لسه فاضية
[ -n "$(ls -A "archive")" ] || touch "archive/.gitkeep"
[ -n "$(ls -A "specs/AASHTO")" ] || touch "specs/AASHTO/.gitkeep"
[ -n "$(ls -A "specs/ACI")" ] || touch "specs/ACI/.gitkeep"
[ -n "$(ls -A "specs/ASTM")" ] || touch "specs/ASTM/.gitkeep"
[ -n "$(ls -A "specs/BS")" ] || touch "specs/BS/.gitkeep"
[ -n "$(ls -A "specs/OTHER")" ] || touch "specs/OTHER/.gitkeep"
[ -n "$(ls -A "specs/SBC")" ] || touch "specs/SBC/.gitkeep"
