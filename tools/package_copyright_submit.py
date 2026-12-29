"""打包《查岗幸存者》软著申报材料，供外部代理（如 Codex）继续填写与提交。"""
import json
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SUBMIT = ROOT / 'douyin' / 'submit'
OUT = SUBMIT / '查岗幸存者_软著申报包.zip'

ENTRIES = [
    (SUBMIT / 'README_FOR_CODEX.md', 'README_FOR_CODEX.md'),
    (SUBMIT / '提示词_给Codex.md', '提示词_给Codex.md'),
    (SUBMIT / 'application_fields.json', 'application_fields.json'),
    (SUBMIT / '软著_源程序.pdf', 'materials/软著_源程序.pdf'),
    (SUBMIT / '软著_操作说明书.pdf', 'materials/软著_操作说明书.pdf'),
    (SUBMIT / '软著_源程序.txt', 'materials/软著_源程序.txt'),
    (SUBMIT / '软著_操作说明书.md', 'materials/软著_操作说明书.md'),
    (SUBMIT / 'identity/身份证_人像面.jpg', 'materials/身份证_人像面.jpg'),
    (SUBMIT / 'identity/身份证_国徽面.jpg', 'materials/身份证_国徽面.jpg'),
    (SUBMIT / '软著_申请表填写对照表.md', 'docs/软著_申请表填写对照表.md'),
    (SUBMIT / '软著申报指南.md', 'docs/软著申报指南.md'),
    (SUBMIT / '自审自查报告_草稿.md', 'docs/自审自查报告_草稿.md'),
    (SUBMIT / '抖音提审与备案清单.md', 'docs/抖音提审与备案清单.md'),
    (ROOT / 'tools/gen_copyright_pdfs.py', 'tools/gen_copyright_pdfs.py'),
    (ROOT / 'tools/gen_copyright_docs.mjs', 'tools/gen_copyright_docs.mjs'),
]

def main():
    fields = json.loads((SUBMIT / 'application_fields.json').read_text(encoding='utf-8'))
    main_text = fields['main_functions_text']
    assert len(''.join(main_text.split())) == fields['main_functions_text_char_count'], '主要功能字数不一致'
    for src, _ in ENTRIES:
        assert src.exists(), f'缺少文件: {src}'

    import pymupdf
    for name in ('软著_源程序.pdf', '软著_操作说明书.pdf'):
        doc = pymupdf.open(SUBMIT / name)
        foot = doc[-1].get_text()
        assert '著作权人：张恒源' in foot, f'{name} 页脚缺少实名'
        assert '__________________' not in foot, f'{name} 页脚仍有占位'
        doc.close()

    with zipfile.ZipFile(OUT, 'w', compression=zipfile.ZIP_DEFLATED, compresslevel=9) as z:
        for src, arc in ENTRIES:
            info = zipfile.ZipInfo('查岗幸存者_软著申报包/' + arc)
            info.compress_type = zipfile.ZIP_DEFLATED
            info.flag_bits |= 0x800  # UTF-8 文件名标志，兼容 Windows / macOS
            z.writestr(info, src.read_bytes())

    with zipfile.ZipFile(OUT) as z:
        assert z.testzip() is None, '压缩包 CRC 校验失败'
        names = z.namelist()
        assert len(names) == len(ENTRIES)
    print(f'zip: {OUT.name}, {len(ENTRIES)} files, {OUT.stat().st_size / 1024:.1f} KiB')

if __name__ == '__main__':
    main()
