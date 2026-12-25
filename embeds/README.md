# LotReel Multi-Dealer VDP Website Embeds

Every paying dealer gets their own folder under `embeds/<dealer-slug>/` with:
- `embed.js` — remotely configurable per-dealer loader (edit position/offset/label anytime without re-emailing the dealer)
- `snippet.html` — exact 1-line `<script>` tag to install on their site
- `install.txt` — ready-to-send email/ticket for their webmaster or platform support
- `preview.html` — live demo page showing the floating Watch Video pill

## Active Dealer Embeds

| Dealer | Slug | Platform | Position | 1-Line Embed Snippet | Live Preview |
|---|---|---|---|---|---|
| **The Trading Post** | `the-trading-post` | carsforsale | `bottom-right` (20px) | `<script src="https://lotreel.co/embed.js" data-dealer="the-trading-post" async></script>` | [Preview](https://lotreel.co/embeds/the-trading-post/preview.html) |

## Add a New Dealer Embed (1 command)

```bash
python3 tools/manage_embed.py add <dealer-slug> \
  --name "Dealer Name" \
  --platform carsforsale \
  --position bottom-right \
  --offset 20 \
  --push
```
