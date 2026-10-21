module.exports = (res, cb) => {
  const parent = {
    write: res.write,
    end: res.end,
    content: undefined,
    ended: false
  }

  res.write = function (content, encoding) {
    accumulate(parent, content, encoding)
    return parent.write.apply(res, arguments)
  }

  res.end = function (content, encoding) {
    if (!parent.ended) {
      parent.ended = true

      accumulate(parent, content, encoding)
      const headers = res.getHeaders()
      const payload = map(res.statusCode, headers, parent.content, encoding)

      setImmediate(() => {
        cb(payload)
      })
    }

    return parent.end.apply(res, arguments)
  }
}

function map (status, headers, data, encoding) {
  return {
    status,
    headers,
    data,
    encoding: typeof encoding === 'string' ? encoding : null
  }
}

function accumulate (parent, content, encoding) {
  if (content && typeof content !== 'function') {
    if (typeof encoding !== 'string' || !Buffer.isEncoding(encoding)) {
      encoding = 'utf8'
    }
    const isUtf8 = ['utf8', 'utf-8'].includes(encoding.toLowerCase())

    if (typeof content === 'string' && isUtf8 && isText(parent.content)) {
      parent.content = (parent.content || '').toString() + content
    } else if (typeof content === 'string' || content instanceof Uint8Array) {
      content = typeof content === 'string'
        ? Buffer.from(content, encoding)
        : Buffer.from(content.buffer, content.byteOffset, content.byteLength)

      let oldContent = parent.content

      if (typeof oldContent === 'string') {
        oldContent = Buffer.from(oldContent)
      } else if (!oldContent) {
        oldContent = Buffer.alloc(0)
      }

      parent.content = Buffer.concat([oldContent, content], oldContent.length + content.length)
    } else {
      parent.content = content
    }
  }
}

function isText (content) {
  // buffers are only decoded to string when the conversion is lossless
  return !Buffer.isBuffer(content) || Buffer.from(content.toString()).equals(content)
}
