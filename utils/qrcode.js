/**
 * QR Code Generator for WeChat Mini Program
 * Simplified implementation based on QR code specification
 * Supports byte mode encoding for URLs and text
 */

class QRCode {
  constructor(text, options = {}) {
    this.text = text;
    this.options = {
      errorCorrectionLevel: 'M',
      typeNumber: 0, // Auto-detect
      margin: 4,
      width: 200,
      color: {
        dark: '#000000',
        light: '#ffffff'
      },
      ...options
    };

    this.modules = null;
    this.moduleCount = 0;
    this.dataBits = [];

    this._init();
  }

  _init() {
    // Encode data to bits
    const encoded = this._encodeText(this.text);
    this.dataBits = encoded;

    // Determine best version
    if (this.options.typeNumber === 0) {
      this.options.typeNumber = this._getBestVersion(this.dataBits.length);
    }

    const typeNumber = this.options.typeNumber;
    this.moduleCount = typeNumber * 4 + 17;

    // Initialize modules array
    this.modules = new Array(this.moduleCount);
    for (let row = 0; row < this.moduleCount; row++) {
      this.modules[row] = new Array(this.moduleCount).fill(false);
    }

    // Place patterns
    this._placePositionPatterns();
    this._placeTimingPatterns();
    this._placeAlignmentPatterns();
    this._placeFormatInfo();

    // Place data
    this._placeData();
  }

  _encodeText(text) {
    let bits = [];

    // Mode indicator (4 bits) - 0100 for byte mode
    bits.push(0, 1, 0, 0);

    // Character count indicator (8 bits for version 1-9)
    const length = text.length;
    for (let i = 7; i >= 0; i--) {
      bits.push((length >> i) & 1);
    }

    // Data bits (byte mode)
    for (let i = 0; i < text.length; i++) {
      const charCode = text.charCodeAt(i) & 0xff;
      for (let j = 7; j >= 0; j--) {
        bits.push((charCode >> j) & 1);
      }
    }

    return bits;
  }

  _getBestVersion(dataLength) {
    // Calculate required bits for byte mode
    const requiredBits = 4 + 8 + dataLength * 8; // mode + count + data

    // Version capacities (byte mode, error correction M)
    const capacities = [
      17, 32, 53, 78, 106, 134, 154, 192, 230, 271,
      321, 367, 425, 458, 520, 586, 644, 718, 792, 858
    ];

    for (let v = 0; v < capacities.length; v++) {
      if (requiredBits <= capacities[v] * 8) {
        return v + 1;
      }
    }
    return 1; // Default to version 1
  }

  _placePositionPatterns() {
    // Three position detection patterns
    this._drawPositionPattern(0, 0);
    this._drawPositionPattern(this.moduleCount - 7, 0);
    this._drawPositionPattern(0, this.moduleCount - 7);
  }

  _drawPositionPattern(row, col) {
    // Outer black border
    for (let i = 0; i < 7; i++) {
      this._setModule(row, col + i, true);
      this._setModule(row + 6, col + i, true);
      this._setModule(row + i, col, true);
      this._setModule(row + i, col + 6, true);
    }

    // Inner white border
    for (let i = 1; i < 6; i++) {
      this._setModule(row + 1, col + i, false);
      this._setModule(row + 5, col + i, false);
      this._setModule(row + i, col + 1, false);
      this._setModule(row + i, col + 5, false);
    }

    // Center black square
    for (let i = 2; i < 5; i++) {
      for (let j = 2; j < 5; j++) {
        this._setModule(row + i, col + j, true);
      }
    }

    // Separator (white border around position patterns)
    for (let i = 0; i < 8; i++) {
      if (row + i < this.moduleCount) {
        this._setModule(row + i, col + 7, false);
        this._setModule(row + i, col - 1, false);
      }
      if (col + i < this.moduleCount) {
        this._setModule(row - 1, col + i, false);
        this._setModule(row + 7, col + i, false);
      }
    }
  }

  _placeTimingPatterns() {
    // Horizontal timing pattern
    for (let i = 8; i < this.moduleCount - 8; i++) {
      this._setModule(6, i, i % 2 === 0);
    }

    // Vertical timing pattern
    for (let i = 8; i < this.moduleCount - 8; i++) {
      this._setModule(i, 6, i % 2 === 0);
    }
  }

  _placeAlignmentPatterns() {
    if (this.options.typeNumber < 2) return;

    const positions = this._getAlignmentPositions();
    for (let i = 0; i < positions.length; i++) {
      for (let j = 0; j < positions.length; j++) {
        const row = positions[i];
        const col = positions[j];

        // Skip if overlapping with position patterns
        if (row < 9 && col < 9) continue;
        if (row < 9 && col > this.moduleCount - 9) continue;
        if (row > this.moduleCount - 9 && col < 9) continue;

        this._drawAlignmentPattern(row, col);
      }
    }
  }

  _getAlignmentPositions() {
    const version = this.options.typeNumber;
    if (version === 1) return [];

    const first = 6;
    const last = this.moduleCount - 7;
    const step = Math.ceil((last - first) / Math.max(1, Math.floor(version / 7)));

    const positions = [first];
    for (let i = first + step; i < last; i += step) {
      positions.push(i);
    }
    positions.push(last);

    return positions;
  }

  _drawAlignmentPattern(row, col) {
    // Outer black
    for (let i = -2; i <= 2; i++) {
      this._setModule(row + i, col - 2, true);
      this._setModule(row + i, col + 2, true);
      this._setModule(row - 2, col + i, true);
      this._setModule(row + 2, col + i, true);
    }

    // Inner white
    for (let i = -1; i <= 1; i++) {
      this._setModule(row + i, col - 1, false);
      this._setModule(row + i, col + 1, false);
      this._setModule(row - 1, col + i, false);
      this._setModule(row + 1, col + i, false);
    }

    // Center black
    this._setModule(row, col, true);
  }

  _placeFormatInfo() {
    // Format information for error correction level M
    const formatInfo = 0x5412; // Error correction M, mask 0

    // Place format bits
    for (let i = 0; i < 15; i++) {
      const bit = (formatInfo >> i) & 1;

      // Horizontal
      if (i < 6) {
        this._setModule(8, i, bit === 1);
      } else if (i < 8) {
        this._setModule(8, i + 1, bit === 1);
      } else {
        this._setModule(8, this.moduleCount - 15 + i, bit === 1);
      }

      // Vertical
      if (i < 8) {
        this._setModule(this.moduleCount - i - 1, 8, bit === 1);
      } else if (i < 9) {
        this._setModule(15 - i, 8, bit === 1);
      } else {
        this._setModule(15 - i - 1, 8, bit === 1);
      }
    }

    // Dark module
    this._setModule(this.moduleCount - 8, 8, true);
  }

  _placeData() {
    // Simple data placement (zigzag pattern)
    let bitIndex = 0;

    for (let right = this.moduleCount - 1; right >= 1; right -= 2) {
      if (right === 6) right--;

      for (let vert = 0; vert < this.moduleCount; vert++) {
        for (let j = 0; j < 2; j++) {
          const x = right - j;
          const upward = ((right + 1) & 2) === 0;
          const y = upward ? this.moduleCount - 1 - vert : vert;

          if (!this.modules[y][x] && bitIndex < this.dataBits.length) {
            this._setModule(y, x, this.dataBits[bitIndex] === 1);
            bitIndex++;
          }
        }
      }
    }
  }

  _setModule(row, col, isDark) {
    if (row >= 0 && row < this.moduleCount && col >= 0 && col < this.moduleCount) {
      this.modules[row][col] = isDark;
    }
  }

  getModuleCount() {
    return this.moduleCount;
  }

  isDark(row, col) {
    if (row < 0 || row >= this.moduleCount || col < 0 || col >= this.moduleCount) {
      return false;
    }
    return this.modules[row][col];
  }

  /**
   * Draw QR code on WeChat canvas
   * @param {Object} ctx - Canvas context
   * @param {Number} canvasWidth - Canvas width
   * @param {Number} canvasHeight - Canvas height
   * @param {String} text - Text to encode
   * @param {Object} options - Drawing options
   */
  static drawOnCanvas(ctx, canvasWidth, canvasHeight, text, options = {}) {
    const qr = new QRCode(text, options);
    const moduleCount = qr.getModuleCount();
    const margin = options.margin || 4;

    // Clear canvas
    ctx.clearRect(0, 0, canvasWidth, canvasHeight);

    // Draw background
    ctx.setFillStyle(options.color?.light || '#ffffff');
    ctx.fillRect(0, 0, canvasWidth, canvasHeight);

    // Calculate module size
    const availableWidth = canvasWidth - margin * 2;
    const availableHeight = canvasHeight - margin * 2;
    const moduleSize = Math.floor(Math.min(availableWidth, availableHeight) / moduleCount);
    const offsetX = Math.floor((canvasWidth - moduleSize * moduleCount) / 2);
    const offsetY = Math.floor((canvasHeight - moduleSize * moduleCount) / 2);

    // Draw modules
    ctx.setFillStyle(options.color?.dark || '#000000');
    for (let row = 0; row < moduleCount; row++) {
      for (let col = 0; col < moduleCount; col++) {
        if (qr.isDark(row, col)) {
          const x = offsetX + col * moduleSize;
          const y = offsetY + row * moduleSize;
          ctx.fillRect(x, y, moduleSize, moduleSize);
        }
      }
    }

    return qr;
  }
}

module.exports = QRCode;
