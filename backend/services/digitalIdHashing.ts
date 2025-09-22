// services/digitalIdHashing.ts - Digital ID Hashing Service
import crypto from 'crypto';
import { Types } from 'mongoose';

export interface DigitalIDData {
  // Personal Information
  name: string;
  idType: 'aadhaar' | 'passport' | 'driver_license' | 'other';
  idNumber: string; // Full number for hashing, only last 4 stored
  issueCountry: string;
  expiryDate?: Date;
  
  // Trip Information
  destination: string;
  purpose: string;
  duration: number;
  startDate: Date;
  endDate: Date;
  
  // Additional Data
  touristId: string;
  timestamp: Date;
}

export interface HashResult {
  hashValue: string;
  salt: string;
  algorithm: string;
  originalDataHash: string;
  iterations: number;
}

export interface VerificationData {
  inputHash: string;
  storedHash: string;
  salt: string;
  algorithm: string;
  iterations: number;
}

export class DigitalIDHashingService {
  private readonly defaultAlgorithm = 'SHA-256';
  private readonly defaultIterations = 100000;
  private readonly saltLength = 32; // 32 bytes = 256 bits

  /**
   * Generate a secure hash of digital ID data
   */
  public generateHash(data: DigitalIDData, algorithm: string = this.defaultAlgorithm): HashResult {
    try {
      // Generate a secure random salt
      const salt = this.generateSalt();
      
      // Normalize and serialize the data
      const normalizedData = this.normalizeData(data);
      const dataString = this.serializeData(normalizedData);
      
      // Generate hash of original data structure (for verification)
      const originalDataHash = this.hashString(dataString, 'SHA-256');
      
      // Generate the main hash with salt and iterations
      const hashValue = this.hashWithSalt(dataString, salt, algorithm, this.defaultIterations);
      
      return {
        hashValue,
        salt,
        algorithm,
        originalDataHash,
        iterations: this.defaultIterations
      };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
      throw new Error(`Hash generation failed: ${errorMessage}`);
    }
  }

  /**
   * Verify a hash against input data
   */
  public verifyHash(inputData: DigitalIDData, verificationData: VerificationData): boolean {
    try {
      // Normalize and serialize input data
      const normalizedData = this.normalizeData(inputData);
      const dataString = this.serializeData(normalizedData);
      
      // Generate hash with stored salt and parameters
      const computedHash = this.hashWithSalt(
        dataString,
        verificationData.salt,
        verificationData.algorithm,
        verificationData.iterations
      );
      
      // Compare hashes using constant-time comparison
      return this.constantTimeCompare(computedHash, verificationData.storedHash);
    } catch (error) {
      console.error('Hash verification failed:', error);
      return false;
    }
  }

  /**
   * Generate a partial hash for public display (truncated for privacy)
   */
  public generatePublicHash(fullHash: string): string {
    // Return first 8 and last 8 characters with ellipsis
    if (fullHash.length < 16) return fullHash;
    return `${fullHash.slice(0, 8)}...${fullHash.slice(-8)}`;
  }

  /**
   * Generate blockchain-compatible hash (specific format)
   */
  public generateBlockchainHash(data: DigitalIDData, nonce?: number): string {
    const normalizedData = this.normalizeData(data);
    const blockchainData = {
      ...normalizedData,
      nonce: nonce || Math.floor(Math.random() * 1000000),
      timestamp: new Date().toISOString(),
      version: '1.0'
    };
    
    const dataString = this.serializeData(blockchainData);
    return this.hashString(dataString, 'SHA-256');
  }

  /**
   * Validate digital ID data before hashing
   */
  public validateData(data: DigitalIDData): { isValid: boolean; errors: string[] } {
    const errors: string[] = [];

    // Validate personal information
    if (!data.name || data.name.trim().length < 2) {
      errors.push('Name must be at least 2 characters');
    }

    if (!data.idType || !['aadhaar', 'passport', 'driver_license', 'other'].includes(data.idType)) {
      errors.push('Valid ID type is required');
    }

    if (!data.idNumber || data.idNumber.length < 4) {
      errors.push('ID number must be at least 4 characters');
    }

    if (!data.issueCountry || data.issueCountry.length < 2) {
      errors.push('Issue country is required');
    }

    // Validate trip information
    if (!data.destination || data.destination.trim().length < 2) {
      errors.push('Destination is required');
    }

    if (!data.purpose) {
      errors.push('Trip purpose is required');
    }

    if (!data.duration || data.duration < 1 || data.duration > 365) {
      errors.push('Trip duration must be between 1 and 365 days');
    }

    if (!data.startDate || !data.endDate) {
      errors.push('Start and end dates are required');
    } else if (data.endDate <= data.startDate) {
      errors.push('End date must be after start date');
    }

    if (!data.touristId) {
      errors.push('Tourist ID is required');
    }

    return {
      isValid: errors.length === 0,
      errors
    };
  }

  /**
   * Generate secure random salt
   */
  private generateSalt(): string {
    return crypto.randomBytes(this.saltLength).toString('hex');
  }

  /**
   * Hash string with salt and iterations (PBKDF2)
   */
  private hashWithSalt(data: string, salt: string, algorithm: string, iterations: number): string {
    const keyLength = algorithm === 'SHA-512' ? 64 : 32;
    const hashAlgorithm = algorithm === 'SHA-512' ? 'sha512' : 'sha256';
    
    const key = crypto.pbkdf2Sync(data, salt, iterations, keyLength, hashAlgorithm);
    return key.toString('hex');
  }

  /**
   * Simple string hashing
   */
  private hashString(data: string, algorithm: string): string {
    const hashAlgorithm = algorithm === 'SHA-512' ? 'sha512' : 'sha256';
    return crypto.createHash(hashAlgorithm).update(data).digest('hex');
  }

  /**
   * Normalize data for consistent hashing
   */
  private normalizeData(data: DigitalIDData): any {
    return {
      // Personal data (normalized)
      name: data.name.trim().toLowerCase(),
      idType: data.idType.toLowerCase(),
      idNumber: data.idNumber.replace(/\s+/g, ''), // Remove all spaces
      issueCountry: data.issueCountry.trim().toUpperCase(),
      expiryDate: data.expiryDate ? data.expiryDate.toISOString().split('T')[0] : null,
      
      // Trip data (normalized)
      destination: data.destination.trim().toLowerCase(),
      purpose: data.purpose.toLowerCase(),
      duration: data.duration,
      startDate: data.startDate.toISOString().split('T')[0],
      endDate: data.endDate.toISOString().split('T')[0],
      
      // Meta data
      touristId: data.touristId.toString(),
      timestamp: data.timestamp ? data.timestamp.toISOString() : new Date().toISOString()
    };
  }

  /**
   * Serialize data to consistent string format
   */
  private serializeData(data: any): string {
    // Sort keys to ensure consistent serialization
    const sortedData: any = {};
    Object.keys(data).sort().forEach(key => {
      sortedData[key] = data[key];
    });
    
    return JSON.stringify(sortedData);
  }

  /**
   * Constant-time string comparison to prevent timing attacks
   */
  private constantTimeCompare(a: string, b: string): boolean {
    if (a.length !== b.length) {
      return false;
    }
    
    let result = 0;
    for (let i = 0; i < a.length; i++) {
      result |= a.charCodeAt(i) ^ b.charCodeAt(i);
    }
    
    return result === 0;
  }

  /**
   * Generate hash metadata for storage
   */
  public generateHashMetadata(data: DigitalIDData): {
    idNumberLast4: string;
    dataChecksum: string;
    confidenceScore: number;
  } {
    // Extract last 4 digits of ID number for storage
    const idNumberLast4 = data.idNumber.slice(-4);
    
    // Generate checksum of non-sensitive data
    const publicData = {
      name: data.name,
      idType: data.idType,
      issueCountry: data.issueCountry,
      destination: data.destination,
      purpose: data.purpose,
      duration: data.duration
    };
    const dataChecksum = this.hashString(JSON.stringify(publicData), 'SHA-256').slice(0, 16);
    
    // Calculate confidence score based on data completeness
    let confidenceScore = 50; // Base score
    
    if (data.name && data.name.length > 2) confidenceScore += 10;
    if (data.idNumber && data.idNumber.length >= 8) confidenceScore += 15;
    if (data.expiryDate && data.expiryDate > new Date()) confidenceScore += 10;
    if (data.destination && data.destination.length > 3) confidenceScore += 5;
    if (data.purpose !== 'other') confidenceScore += 5;
    if (data.duration >= 7) confidenceScore += 5; // Week+ trips more substantial
    
    confidenceScore = Math.min(100, confidenceScore);
    
    return {
      idNumberLast4,
      dataChecksum,
      confidenceScore
    };
  }

  /**
   * Generate QR code data for digital ID
   */
  public generateQRCodeData(hashValue: string, publicMetadata: any): string {
    const qrData = {
      version: '1.0',
      type: 'digital_id_hash',
      hash: this.generatePublicHash(hashValue),
      metadata: {
        name: publicMetadata.name,
        idType: publicMetadata.idType,
        country: publicMetadata.issueCountry,
        destination: publicMetadata.destination,
        valid: publicMetadata.verificationStatus === 'verified'
      },
      timestamp: new Date().toISOString(),
      checksum: this.hashString(hashValue + JSON.stringify(publicMetadata), 'SHA-256').slice(0, 8)
    };
    
    return JSON.stringify(qrData);
  }

  /**
   * Batch hash generation for multiple IDs
   */
  public async generateBatchHashes(dataArray: DigitalIDData[]): Promise<HashResult[]> {
    const results: HashResult[] = [];
    
    for (const data of dataArray) {
      try {
        const hashResult = this.generateHash(data);
        results.push(hashResult);
      } catch (error) {
        console.error(`Failed to hash data for tourist ${data.touristId}:`, error);
        // Continue with other entries
      }
    }
    
    return results;
  }

  /**
   * Get supported algorithms
   */
  public getSupportedAlgorithms(): string[] {
    return ['SHA-256', 'SHA-512'];
  }

  /**
   * Get hash strength assessment
   */
  public assessHashStrength(algorithm: string, iterations: number, saltLength: number): {
    strength: 'weak' | 'medium' | 'strong' | 'very_strong';
    score: number;
    recommendations: string[];
  } {
    let score = 0;
    const recommendations: string[] = [];
    
    // Algorithm strength
    if (algorithm === 'SHA-256') score += 20;
    else if (algorithm === 'SHA-512') score += 25;
    else recommendations.push('Use SHA-256 or SHA-512');
    
    // Iterations strength
    if (iterations >= 100000) score += 30;
    else if (iterations >= 50000) score += 20;
    else if (iterations >= 10000) score += 10;
    else recommendations.push('Use at least 10,000 iterations');
    
    // Salt length strength
    if (saltLength >= 32) score += 25;
    else if (saltLength >= 16) score += 15;
    else if (saltLength >= 8) score += 10;
    else recommendations.push('Use at least 8 bytes of salt');
    
    // General security
    score += 25; // Base score for using proper hashing
    
    let strength: 'weak' | 'medium' | 'strong' | 'very_strong';
    if (score >= 80) strength = 'very_strong';
    else if (score >= 60) strength = 'strong';
    else if (score >= 40) strength = 'medium';
    else strength = 'weak';
    
    return { strength, score, recommendations };
  }
}

export default DigitalIDHashingService;