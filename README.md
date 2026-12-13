# LocalChat 近语

A tidy, mobile-first, peer-to-peer chat app. Two people on the same network connect directly through WebRTC, with no server and no account. Messages travel only between the two devices.

LocalChat supports English and Chinese, and it is designed to look good on iPhone and Android.

## Features

- **Direct connection:** Messages go straight between two browsers using WebRTC data channels.
- **No accounts or servers:** Connect by exchanging a short code. Nothing is stored remotely.
- **Short connection codes:** Invite and reply codes are compressed with `deflate-raw` to keep them short enough to copy and paste.
- **Bilingual interface:** English and 简体中文, with a language toggle.
- **Automatic language detection:** On first visit, Chinese browsers see Chinese and all others see English. The choice is saved on the device.
- **Mobile-first design:** Soft pink and purple palette, bubble-style chat, and support for the iPhone notch and home indicator.
- **Safe message display:** Incoming text is rendered as plain text, never as HTML.
- **Leave confirmation:** The app asks before you end a chat.
- **Clipboard fallback:** Copy still works on browsers where the Clipboard API is unavailable.

## Project structure

```
.
├── index.html          # Page structure and markup
├── css/
│   ├── base.css        # Variables, reset, typography
│   ├── layout.css      # Page layout and responsive rules
│   └── components.css  # Buttons, cards, chat bubbles, inputs
└── js/
    ├── i18n.js         # Language detection, storage, dictionary
    ├── rtc.js          # WebRTC connection and code compression
    ├── ui.js           # DOM updates and event binding
    └── app.js          # Entry point
```

All JavaScript is wrapped in IIFEs and namespaced under `window.LocalChat`.

## Getting started

LocalChat has no build step and no dependencies. Serve the folder with any static file server. For example:

```bash
# Python 3
python3 -m http.server 8080

# Node.js
npx serve .
```

Then open `http://localhost:8080` in two browsers, or on two devices on the same network. Using a local server avoids some browser restrictions that apply to `file://` pages.

## How to connect

1. **Person A** taps **Create invite** and sends the invite code to Person B.
2. **Person B** pastes the invite code and taps **Create reply**.
3. **Person B** sends the reply code back to Person A.
4. **Person A** pastes the reply code and taps **Connect**.

Once the status shows connected, you can send messages. Tap **Leave** to end the chat.

## Browser and device support

- iPhone: Safari on iOS 16 or later
- Android: Chrome or Edge
- Desktop: current Chrome, Edge, Firefox, or Safari

Both devices must be able to reach each other. Most home and office Wi-Fi networks work. Some corporate networks, guest networks, and VPNs block direct connections.

## Privacy

- Messages are sent directly between the two browsers.
- No message content, codes, or language settings are sent to a server.
- The only data stored on the device is the chosen language, in `localStorage`.
- Connection codes contain network addresses, so share them only with the person you are chatting with.

## Known limitations

- Both users must be online at the same time. Messages are not stored or queued.
- Connection codes must be exchanged manually, for example by message or in person.
- Connections can fail on restrictive networks because no relay server is used.
- The app waits up to 8 seconds for network candidates. On very slow networks, a code may be incomplete.

## Contributing

Issues and pull requests are welcome. Please keep the file split and the IIFE and `window.LocalChat` namespace pattern. Add any new interface text to the dictionary in `js/i18n.js` in both English and Chinese.

## License

Add your license here, for example MIT.

---

# LocalChat 近语（中文说明）

一个简洁、移动端优先的点对点聊天应用。同一局域网内的两人可以通过 WebRTC 直接连接，无需服务器，也无需注册账号。消息只在两台设备之间传递。

## 功能

- **直连通信：** 通过 WebRTC 数据通道在两个浏览器之间直接传递消息。
- **无需账号或服务器：** 交换一段简短的连接码即可开始聊天，数据不会存储在远程。
- **短连接码：** 使用 `deflate-raw` 压缩邀请码和回复码，便于复制粘贴。
- **中英双语：** 支持简体中文和英文，可随时切换。
- **自动识别语言：** 首次打开时，中文浏览器显示中文，其他浏览器显示英文。选择会保存在设备上。
- **适配手机：** 柔和的粉紫配色，气泡式聊天界面，并适配 iPhone 刘海和底部横条。
- **安全显示：** 收到的文字以纯文本显示，不会被当作 HTML 执行。
- **退出确认：** 结束聊天前会先提示确认。

## 使用方法

1. **A 用户** 点击“创建邀请”，把邀请码发给 B 用户。
2. **B 用户** 粘贴邀请码，点击“创建回复”。
3. **B 用户** 把回复码发回给 A 用户。
4. **A 用户** 粘贴回复码，点击“连接”。

状态显示为已连接后即可发送消息。点击“离开”即可结束聊天。

## 隐私

- 消息在两个浏览器之间直接传输。
- 消息内容、连接码和语言设置都不会发送到服务器。
- 设备上仅保存语言选择（使用 `localStorage`）。
- 连接码包含网络地址，请只发给你要聊天的人。
