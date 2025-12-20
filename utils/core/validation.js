/**
 * 数据验证工具类
 * 提供常用的数据验证方法
 */

import { ERROR_CODES } from '../../constants'

class Validation {
  /**
   * 验证必填字段
   */
  static required(value, message = '此字段为必填项') {
    if (value === null || value === undefined || value === '') {
      return {
        valid: false,
        message,
        code: ERROR_CODES.VALIDATION_REQUIRED
      }
    }
    return { valid: true }
  }

  /**
   * 验证字符串长度
   */
  static length(value, min = 0, max = Infinity, message = `长度应在${min}-${max}之间`) {
    if (typeof value !== 'string') {
      return {
        valid: false,
        message: '必须是字符串',
        code: ERROR_CODES.VALIDATION_TYPE
      }
    }

    if (value.length < min || value.length > max) {
      return {
        valid: false,
        message,
        code: ERROR_CODES.VALIDATION_LENGTH
      }
    }

    return { valid: true }
  }

  /**
   * 验证邮箱格式
   */
  static email(value, message = '请输入有效的邮箱地址') {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

    if (!emailRegex.test(value)) {
      return {
        valid: false,
        message,
        code: ERROR_CODES.VALIDATION_FORMAT
      }
    }

    return { valid: true }
  }

  /**
   * 验证手机号格式
   */
  static phone(value, message = '请输入有效的手机号码') {
    const phoneRegex = /^1[3-9]\d{9}$/

    if (!phoneRegex.test(value)) {
      return {
        valid: false,
        message,
        code: ERROR_CODES.VALIDATION_FORMAT
      }
    }

    return { valid: true }
  }

  /**
   * 验证URL格式
   */
  static url(value, message = '请输入有效的URL地址') {
    try {
      new URL(value)
      return { valid: true }
    } catch {
      return {
        valid: false,
        message,
        code: ERROR_CODES.VALIDATION_FORMAT
      }
    }
  }

  /**
   * 验证数字范围
   */
  static range(value, min = -Infinity, max = Infinity, message = `数值应在${min}-${max}之间`) {
    const num = Number(value)

    if (isNaN(num)) {
      return {
        valid: false,
        message: '必须是数字',
        code: ERROR_CODES.VALIDATION_TYPE
      }
    }

    if (num < min || num > max) {
      return {
        valid: false,
        message,
        code: ERROR_CODES.VALIDATION_RANGE
      }
    }

    return { valid: true }
  }

  /**
   * 验证正则表达式
   */
  static pattern(value, regex, message = '格式不正确') {
    if (!regex.test(value)) {
      return {
        valid: false,
        message,
        code: ERROR_CODES.VALIDATION_PATTERN
      }
    }

    return { valid: true }
  }

  /**
   * 验证文件类型
   */
  static fileType(fileName, allowedTypes, message = '文件类型不支持') {
    const extension = fileName.split('.').pop().toLowerCase()

    if (!allowedTypes.includes(extension)) {
      return {
        valid: false,
        message: `${message}，支持的类型：${allowedTypes.join(', ')}`,
        code: ERROR_CODES.VALIDATION_FILE_TYPE
      }
    }

    return { valid: true }
  }

  /**
   * 验证文件大小
   */
  static fileSize(fileSize, maxSize, message = '文件大小超出限制') {
    if (fileSize > maxSize) {
      const maxSizeMB = (maxSize / 1024 / 1024).toFixed(2)
      const fileSizeMB = (fileSize / 1024 / 1024).toFixed(2)
      return {
        valid: false,
        message: `${message}，最大${maxSizeMB}MB，当前${fileSizeMB}MB`,
        code: ERROR_CODES.VALIDATION_FILE_SIZE
      }
    }

    return { valid: true }
  }

  /**
   * 验证3D模型文件
   */
  static modelFile(fileName, fileSize) {
    const allowedTypes = ['glb', 'gltf', 'obj', 'fbx']
    const maxSize = 50 * 1024 * 1024 // 50MB

    const typeResult = this.fileType(fileName, allowedTypes, '模型文件类型不支持')
    if (!typeResult.valid) return typeResult

    const sizeResult = this.fileSize(fileSize, maxSize, '模型文件大小超出限制')
    if (!sizeResult.valid) return sizeResult

    return { valid: true }
  }

  /**
   * 验证图片文件
   */
  static imageFile(fileName, fileSize) {
    const allowedTypes = ['jpg', 'jpeg', 'png', 'gif', 'webp']
    const maxSize = 10 * 1024 * 1024 // 10MB

    const typeResult = this.fileType(fileName, allowedTypes, '图片文件类型不支持')
    if (!typeResult.valid) return typeResult

    const sizeResult = this.fileSize(fileSize, maxSize, '图片文件大小超出限制')
    if (!sizeResult.valid) return sizeResult

    return { valid: true }
  }

  /**
   * 验证用户名
   */
  static username(value, message = '用户名格式不正确') {
    return this.pattern(
      value,
      /^[a-zA-Z0-9_]{4,20}$/,
      message || '用户名应为4-20位字母、数字或下划线'
    )
  }

  /**
   * 验证密码强度
   */
  static password(value, options = {}) {
    const {
      minLength = 8,
      requireUppercase = true,
      requireLowercase = true,
      requireNumbers = true,
      requireSpecialChars = false
    } = options

    const errors = []

    if (value.length < minLength) {
      errors.push(`至少${minLength}位字符`)
    }

    if (requireUppercase && !/[A-Z]/.test(value)) {
      errors.push('至少1个大写字母')
    }

    if (requireLowercase && !/[a-z]/.test(value)) {
      errors.push('至少1个小写字母')
    }

    if (requireNumbers && !/\d/.test(value)) {
      errors.push('至少1个数字')
    }

    if (requireSpecialChars && !/[!@#$%^&*(),.?":{}|<>]/.test(value)) {
      errors.push('至少1个特殊字符')
    }

    if (errors.length > 0) {
      return {
        valid: false,
        message: `密码强度不足：${errors.join('、')}`,
        code: ERROR_CODES.VALIDATION_PASSWORD
      }
    }

    return { valid: true }
  }

  /**
   * 验证对象属性
   */
  static object(obj, rules, options = {}) {
    const { stopOnFirstError = false } = options
    const errors = {}
    let isValid = true

    for (const [field, fieldRules] of Object.entries(rules)) {
      const value = obj[field]
      const fieldErrors = []

      for (const rule of fieldRules) {
        const result = this.validate(value, rule)
        if (!result.valid) {
          fieldErrors.push(result.message)
          isValid = false

          if (stopOnFirstError) {
            break
          }
        }
      }

      if (fieldErrors.length > 0) {
        errors[field] = fieldErrors

        if (stopOnFirstError) {
          break
        }
      }
    }

    return {
      valid: isValid,
      errors,
      data: isValid ? obj : null
    }
  }

  /**
   * 验证单个值
   */
  static validate(value, rule) {
    const { type, ...options } = rule

    switch (type) {
      case 'required':
        return this.required(value, options.message)

      case 'length':
        return this.length(value, options.min, options.max, options.message)

      case 'email':
        return this.email(value, options.message)

      case 'phone':
        return this.phone(value, options.message)

      case 'url':
        return this.url(value, options.message)

      case 'range':
        return this.range(value, options.min, options.max, options.message)

      case 'pattern':
        return this.pattern(value, options.regex, options.message)

      case 'username':
        return this.username(value, options.message)

      case 'password':
        return this.password(value, options)

      case 'fileType':
        return this.fileType(value, options.types, options.message)

      case 'fileSize':
        return this.fileSize(value, options.maxSize, options.message)

      case 'modelFile':
        return this.modelFile(options.fileName, value)

      case 'imageFile':
        return this.imageFile(options.fileName, value)

      default:
        return { valid: true }
    }
  }

  /**
   * 验证藏品数据
   */
  static collection(collection) {
    const rules = {
      title: [
        { type: 'required', message: '藏品标题不能为空' },
        { type: 'length', min: 1, max: 100, message: '标题长度应在1-100字符之间' }
      ],
      description: [
        { type: 'length', max: 1000, message: '描述不能超过1000字符' }
      ],
      category: [
        { type: 'required', message: '请选择藏品分类' }
      ],
      tags: [
        { type: 'length', max: 10, message: '标签数量不能超过10个' }
      ],
      modelFile: [
        { type: 'required', message: '请上传3D模型文件' }
      ]
    }

    return this.object(collection, rules)
  }

  /**
   * 验证用户数据
   */
  static user(user) {
    const rules = {
      nickName: [
        { type: 'required', message: '昵称不能为空' },
        { type: 'length', min: 2, max: 20, message: '昵称长度应在2-20字符之间' }
      ],
      email: [
        { type: 'email', message: '请输入有效的邮箱地址' }
      ],
      phone: [
        { type: 'phone', message: '请输入有效的手机号码' }
      ]
    }

    return this.object(user, rules)
  }

  /**
   * 验证搜索参数
   */
  static searchParams(params) {
    const rules = {
      keyword: [
        { type: 'length', min: 1, max: 50, message: '搜索关键词长度应在1-50字符之间' }
      ],
      category: [
        { type: 'length', max: 20, message: '分类参数过长' }
      ],
      page: [
        { type: 'range', min: 1, max: 1000, message: '页码应在1-1000之间' }
      ],
      pageSize: [
        { type: 'range', min: 1, max: 100, message: '每页数量应在1-100之间' }
      ]
    }

    return this.object(params, rules)
  }
}

export default Validation