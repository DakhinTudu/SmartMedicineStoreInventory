package com.medicalstore.service;

import com.google.zxing.BarcodeFormat;
import com.google.zxing.EncodeHintType;
import com.google.zxing.WriterException;
import com.google.zxing.common.BitMatrix;
import com.google.zxing.qrcode.QRCodeWriter;
import com.google.zxing.qrcode.decoder.ErrorCorrectionLevel;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.core.io.Resource;
import org.springframework.stereotype.Service;

import javax.imageio.ImageIO;
import java.awt.*;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.math.BigDecimal;
import java.util.HashMap;
import java.util.Map;

@Service
public class UpiQrService {
    
    @Value("${upi.id:dtudu195-1@okicici}")
    private String defaultUpiId;
    
    @Value("${upi.receiver-name:DakhinTudu}")
    private String defaultReceiverName;

    /**
     * Generate UPI QR code for payment with transaction reference
     * @param amount Payment amount
     * @param transactionNote Transaction note/description
     * @param transactionRef Transaction reference (bill reference) - Format: BILL_YYYYMMDD_NUMBER
     * @return QR code image as Resource
     */
    public Resource generateUpiQrCode(BigDecimal amount, String transactionNote, String transactionRef) {
        // Validate amount
        if (amount == null || amount.compareTo(BigDecimal.ZERO) <= 0) {
            throw new IllegalArgumentException("Payment amount must be greater than zero");
        }
        
        // Always use configured UPI ID from application.yml (not from store)
        // This ensures consistent UPI ID across all QR codes
        String upiId = defaultUpiId;
        
        // Always use configured receiver name from application.yml
        String receiverName = defaultReceiverName;
        if (receiverName.length() > 50) {
            receiverName = receiverName.substring(0, 50); // UPI has character limit
        }
        
        // Log for debugging
        System.out.println("Using UPI ID: " + upiId);
        System.out.println("Using Receiver Name: " + receiverName);
        System.out.println("Transaction Reference: " + transactionRef);

        // Sanitize transaction note - URL encode properly
        String note = transactionNote != null ? transactionNote.trim() : "Payment";
        if (note.length() > 50) {
            note = note.substring(0, 50); // Limit note length
        }
        // URL encode the note (spaces become %20, etc.)
        try {
            note = java.net.URLEncoder.encode(note, java.nio.charset.StandardCharsets.UTF_8.toString());
        } catch (java.io.UnsupportedEncodingException e) {
            note = note.replaceAll("\\s+", "%20"); // Fallback: just replace spaces
        }

        // Format amount - remove decimal places if whole number (e.g., 100 instead of 100.00)
        // UPI format: am=100 for whole numbers, am=100.50 for decimals
        String amountStr = amount.stripTrailingZeros().toPlainString();

        // Sanitize transaction reference - URL encode properly
        String tr = transactionRef != null ? transactionRef.trim() : "";
        if (tr.length() > 50) {
            tr = tr.substring(0, 50); // Limit transaction ref length
        }
        // URL encode the transaction reference
        try {
            tr = java.net.URLEncoder.encode(tr, java.nio.charset.StandardCharsets.UTF_8.toString());
        } catch (java.io.UnsupportedEncodingException e) {
            tr = tr.replaceAll("\\s+", "%20"); // Fallback: just replace spaces
        }

        // Build UPI payment URL with transaction reference
        // Format: upi://pay?pa=UPI_ID&pn=RECEIVER_NAME&am=AMOUNT&cu=INR&tn=NOTE&tr=TRANSACTION_REF
        // Example: upi://pay?pa=dtudu195-1@okicici&pn=DakhinTudu&am=245.50&cu=INR&tn=Payment&tr=BILL_20251214_001
        String upiData;
        if (tr != null && !tr.isEmpty()) {
            upiData = String.format(
                "upi://pay?pa=%s&pn=%s&am=%s&cu=INR&tn=%s&tr=%s",
                upiId,
                receiverName,
                amountStr,
                note,
                tr
            );
        } else {
            // Fallback to old format if no transaction reference
            upiData = String.format(
                "upi://pay?pa=%s&pn=%s&am=%s&cu=INR&tn=%s",
                upiId,
                receiverName,
                amountStr,
                note
            );
        }
        
        // Log for debugging (remove in production)
        System.out.println("Generated UPI URL: " + upiData);

        try {
            // Generate QR Code
            QRCodeWriter qrCodeWriter = new QRCodeWriter();
            Map<EncodeHintType, Object> hints = new HashMap<>();
            hints.put(EncodeHintType.ERROR_CORRECTION, ErrorCorrectionLevel.L);
            hints.put(EncodeHintType.CHARACTER_SET, "UTF-8");
            hints.put(EncodeHintType.MARGIN, 1);

            BitMatrix bitMatrix = qrCodeWriter.encode(upiData, BarcodeFormat.QR_CODE, 300, 300, hints);

            // Convert to image
            int width = bitMatrix.getWidth();
            int height = bitMatrix.getHeight();
            BufferedImage image = new BufferedImage(width, height, BufferedImage.TYPE_INT_RGB);
            image.createGraphics();

            Graphics2D graphics = (Graphics2D) image.getGraphics();
            graphics.setColor(Color.WHITE);
            graphics.fillRect(0, 0, width, height);
            graphics.setColor(Color.BLACK);

            for (int x = 0; x < width; x++) {
                for (int y = 0; y < height; y++) {
                    if (bitMatrix.get(x, y)) {
                        graphics.fillRect(x, y, 1, 1);
                    }
                }
            }

            // Convert to byte array
            ByteArrayOutputStream baos = new ByteArrayOutputStream();
            ImageIO.write(image, "PNG", baos);

            return new ByteArrayResource(baos.toByteArray());
        } catch (WriterException | IOException e) {
            throw new RuntimeException("Error generating UPI QR code", e);
        }
    }

    /**
     * Get UPI payment URL string with transaction reference
     */
    public String getUpiPaymentUrl(BigDecimal amount, String transactionNote, String transactionRef) {
        // Always use configured UPI ID from application.yml
        String upiId = defaultUpiId;
        
        // Always use configured receiver name from application.yml
        String receiverName = defaultReceiverName;
        
        // Format amount - remove decimal places if whole number
        String amountStr = amount.stripTrailingZeros().toPlainString();
        
        // URL encode transaction note
        String note = transactionNote != null ? transactionNote.trim() : "Payment";
        try {
            note = java.net.URLEncoder.encode(note, java.nio.charset.StandardCharsets.UTF_8.toString());
        } catch (java.io.UnsupportedEncodingException e) {
            note = note.replaceAll("\\s+", "%20");
        }

        // URL encode transaction reference
        String tr = transactionRef != null ? transactionRef.trim() : "";
        try {
            tr = java.net.URLEncoder.encode(tr, java.nio.charset.StandardCharsets.UTF_8.toString());
        } catch (java.io.UnsupportedEncodingException e) {
            tr = tr.replaceAll("\\s+", "%20");
        }

        if (tr != null && !tr.isEmpty()) {
            return String.format(
                "upi://pay?pa=%s&pn=%s&am=%s&cu=INR&tn=%s&tr=%s",
                upiId,
                receiverName,
                amountStr,
                note,
                tr
            );
        } else {
            return String.format(
                "upi://pay?pa=%s&pn=%s&am=%s&cu=INR&tn=%s",
                upiId,
                receiverName,
                amountStr,
                note
            );
        }
    }
}

