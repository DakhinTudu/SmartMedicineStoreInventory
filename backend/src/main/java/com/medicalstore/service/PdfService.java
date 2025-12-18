package com.medicalstore.service;

import com.medicalstore.dto.BillResponse;
import com.medicalstore.entity.Store;
import com.medicalstore.repository.StoreRepository;
import com.medicalstore.security.StoreContext;
import lombok.RequiredArgsConstructor;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.core.io.Resource;
import org.springframework.stereotype.Service;

import com.itextpdf.kernel.colors.ColorConstants;
import com.itextpdf.kernel.pdf.PdfDocument;
import com.itextpdf.kernel.pdf.PdfWriter;
import com.itextpdf.layout.Document;
import com.itextpdf.layout.element.Paragraph;
import com.itextpdf.layout.element.Table;
import com.itextpdf.layout.properties.TextAlignment;
import com.itextpdf.layout.properties.UnitValue;

import java.io.ByteArrayOutputStream;
import java.math.BigDecimal;
import java.time.format.DateTimeFormatter;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class PdfService {

    private final StoreRepository storeRepository;
    private final StoreContext storeContext;

    public Resource generateInvoicePdf(BillResponse bill) {
        UUID storeId = storeContext.getCurrentStoreId();
        Store store = storeRepository.findById(storeId)
                .orElseThrow(() -> new RuntimeException("Store not found"));

        ByteArrayOutputStream baos = new ByteArrayOutputStream();
        
        try {
            PdfWriter writer = new PdfWriter(baos);
            PdfDocument pdf = new PdfDocument(writer);
            Document document = new Document(pdf);

            // Header
            Paragraph title = new Paragraph("INVOICE")
                    .setFontSize(24)
                    .setBold()
                    .setTextAlignment(TextAlignment.CENTER)
                    .setMarginBottom(20);
            document.add(title);

            // Store Information
            Paragraph storeInfo = new Paragraph()
                    .add(new Paragraph(store.getName()).setBold().setFontSize(14))
                    .add(new Paragraph(store.getAddress()))
                    .add(new Paragraph("GST: " + (store.getGstNumber() != null ? store.getGstNumber() : "N/A")))
                    .setMarginBottom(20);
            document.add(storeInfo);

            // Bill Details
            Paragraph billDetails = new Paragraph()
                    .add(new Paragraph("Bill Number: " + bill.getBillNumber()).setBold())
                    .add(new Paragraph("Date: " + bill.getCreatedAt().format(DateTimeFormatter.ofPattern("dd MMM yyyy HH:mm"))))
                    .add(new Paragraph("Cashier: " + bill.getCreatedBy()))
                    .setMarginBottom(20);
            document.add(billDetails);

            // Items Table
            float[] columnWidths = {3, 1, 1, 1, 1};
            Table table = new Table(UnitValue.createPercentArray(columnWidths)).useAllAvailableWidth();

            // Table Header
            table.addHeaderCell(new Paragraph("Item").setBold().setBackgroundColor(ColorConstants.LIGHT_GRAY));
            table.addHeaderCell(new Paragraph("Qty").setBold().setBackgroundColor(ColorConstants.LIGHT_GRAY));
            table.addHeaderCell(new Paragraph("Unit Price").setBold().setBackgroundColor(ColorConstants.LIGHT_GRAY));
            table.addHeaderCell(new Paragraph("Subtotal").setBold().setBackgroundColor(ColorConstants.LIGHT_GRAY));

            // Table Rows
            for (var item : bill.getItems()) {
                table.addCell(new Paragraph(item.getMedicineName()));
                table.addCell(new Paragraph(String.valueOf(item.getQuantity())));
                table.addCell(new Paragraph("₹" + item.getUnitPrice().toString()));
                table.addCell(new Paragraph("₹" + item.getSubtotal().toString()));
            }

            document.add(table);

            // Total
            Paragraph total = new Paragraph()
                    .add(new Paragraph("Total Amount: ₹" + bill.getTotalAmount().toString())
                            .setBold()
                            .setFontSize(16)
                            .setTextAlignment(TextAlignment.RIGHT)
                            .setMarginTop(20));
            document.add(total);

            // Footer
            Paragraph footer = new Paragraph("Thank you for your business!")
                    .setTextAlignment(TextAlignment.CENTER)
                    .setMarginTop(30)
                    .setFontSize(10)
                    .setFontColor(ColorConstants.GRAY);
            document.add(footer);

            document.close();
        } catch (Exception e) {
            throw new RuntimeException("Error generating PDF", e);
        }

        return new ByteArrayResource(baos.toByteArray());
    }
}

