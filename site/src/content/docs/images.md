---
order: 6
group: author
---

# 上传与调整图片

在宿主应用提供存储回调，让编辑器显示上传队列与进度。上传完成后，正文里会出现可再次加载的图片地址。

## 接入宿主上传方法 {#upload}

`uploadImage` 是应用自己的上传方法，应返回可读取的图片 URL，并将收到的 `signal` 传给网络请求。将 `image` 加入工具栏 `groups` 才会显示入口。

```tsx
<MarkdownWysiwygEditor
  imageUpload={{
    accept: 'image/*',
    maxSize: 5 * 1024 * 1024,
    upload: uploadImage,
  }}
/>
```

## 检查导出尺寸 {#resize}

上传完成后拖动图片手柄，再导出 Markdown。手动设置的宽高会随 `<img>` 保存。上传进行中的占位块会从导出的正文中省略，可以安全地自动保存编辑进度。

<!-- en -->

# Upload and resize images

Provide a storage callback in the host application. The editor displays progress and replaces the upload block with the resulting image URL.

## Connect the host upload function {#upload}

Implement `uploadImage` in your application. Return a readable image URL and forward the supplied `signal` to the network request. Include `image` in the toolbar's `groups` to display the action.

```tsx
<MarkdownWysiwygEditor
  imageUpload={{
    accept: 'image/*',
    maxSize: 5 * 1024 * 1024,
    upload: uploadImage,
  }}
/>
```

## Check the exported dimensions {#resize}

Drag an image handle after the upload completes, then export the Markdown. Explicit dimensions are saved on an `<img>` element. Pending placeholders are omitted from the exported body during autosave.
