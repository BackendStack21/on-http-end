/* global describe, it, beforeEach */

const onFinished = require('../index')
const expect = require('chai').expect

describe('on-http-end', () => {
  let data
  let res

  beforeEach((done) => {
    data = ''
    res = {
      statusCode: 200,
      getHeaders: () => {
        return {}
      },
      write: function (content) {
        if (content) data += content
      },
      end: function (content, encoding) {
        if (content) data += content
      }
    }

    done()
  })

  it('should accumulate string content', function (done) {
    onFinished(res, (payload) => {
      expect(payload.data).to.equal('hello world')
      expect(data).to.equal('hello world')
      done()
    })

    res.write(undefined)
    res.write('h')
    res.write(Buffer.from('ello'))
    res.write(' ')
    res.end('world')
  })

  it('should support multiple callback registrations', function (done) {
    onFinished(res, (payload) => {
      expect(payload.data).to.equal('hello world')
      expect(data).to.equal('hello world')
    })
    onFinished(res, (payload) => {
      expect(payload.data).to.equal('hello world')
      expect(data).to.equal('hello world')
    })
    onFinished(res, (payload) => {
      expect(payload.data).to.equal('hello world')
      expect(data).to.equal('hello world')
      done()
    })

    res.write(undefined)
    res.write('h')
    res.write(Buffer.from('ello'))
    res.write(' ')
    res.end('world')
  })

  it('should accumulate content and encoding', function (done) {
    onFinished(res, (payload) => {
      expect(payload.encoding).to.equal('utf-8')
      done()
    })

    res.end('Hello', 'utf-8')
  })

  it('should accumulate non-string content', function (done) {
    onFinished(res, (payload) => {
      expect(payload.data).to.equal(true)
      done()
    })

    res.end(true)

    // checks recursiveness is prevented
    res.end(true)
  })

  it('should accumulate buffer content', function (done) {
    onFinished(res, (payload) => {
      expect(payload.data.toString()).to.equal(Buffer.from('Hello World!').toString())
      done()
    })

    res.write(Buffer.from('Hello '))
    res.write(Buffer.from('World!'))

    res.end()
  })
  it('should not capture a callback passed as the only end() argument', function (done) {
    let called = false
    res.end = function (cb) {
      if (typeof cb === 'function') cb()
    }
    onFinished(res, (payload) => {
      expect(payload.data).to.equal(undefined)
      expect(payload.encoding).to.equal(null)
      expect(called).to.equal(true)
      done()
    })

    res.end(() => { called = true })
  })

  it('should not capture a callback passed as write() argument', function (done) {
    onFinished(res, (payload) => {
      expect(payload.data).to.equal('hello')
      done()
    })

    res.write(() => {})
    res.end('hello')
  })

  it('should preserve binary bytes when a string follows a buffer', function (done) {
    onFinished(res, (payload) => {
      expect(Buffer.isBuffer(payload.data)).to.equal(true)
      expect(payload.data.equals(Buffer.from([0xff, 0xfe, 0x61]))).to.equal(true)
      done()
    })

    res.write(Buffer.from([0xff, 0xfe]))
    res.end('a')
  })

  it('should honor write() encoding for string chunks', function (done) {
    onFinished(res, (payload) => {
      expect(payload.data.toString()).to.equal('hello world')
      done()
    })

    res.write('68656c6c6f', 'hex')
    res.end(Buffer.from(' world'))
  })

  it('should honor end() encoding for string chunks', function (done) {
    onFinished(res, (payload) => {
      expect(payload.data.toString()).to.equal('hello world')
      expect(payload.encoding).to.equal('base64')
      done()
    })

    res.write(Buffer.from('hello '))
    res.end(Buffer.from('world').toString('base64'), 'base64')
  })

  it('should accumulate Uint8Array content', function (done) {
    onFinished(res, (payload) => {
      expect(payload.data.toString()).to.equal('hello world')
      done()
    })

    res.write(new Uint8Array(Buffer.from('hello ')))
    res.end(new Uint8Array(Buffer.from('world')))
  })
})
