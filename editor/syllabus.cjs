// Starting units for the original catalogue. A deliberately empty list stays empty.
module.exports={
 MM:[
 ['Material and supplier records','Read the purchasing and inventory views of a motor housing. Identify the plant, storage location, purchasing unit and supplier before creating a requisition.'],
 ['Purchase orders','Turn a requisition into a purchase order. Check delivery dates, order quantities, prices and the approval path.'],
 ['Goods receipt and stock','Post a partial delivery, inspect the material document and reconcile the stock balance with the remaining open quantity.'],
 ['Invoice verification','Compare the invoice with the purchase order and goods receipt. Investigate a quantity variance and explain the effect on accounts payable.']],
 SD:[
 ['Quotation and pricing','Identify the sales area and partner roles. Prepare a quotation and trace the conditions behind the net price.'],
 ['Order entry and availability','Create a sales order with reference to the quote. Review the confirmed quantity and schedule lines.'],
 ['Delivery and goods issue','Split an order into two deliveries, record picking and follow the stock changes after goods issue.'],
 ['Billing and document flow','Create the billing documents, reconcile the invoiced quantities and trace the posting to accounts receivable.']],
 FICO:[
 ['Accounts and organisational structure','Map a transaction to its company code, general ledger account and cost centre. Explain the debit and credit entries.'],
 ['Payables and receivables','Record a supplier invoice and a customer payment. Identify the open items and review their clearing status.'],
 ['Reconciliation','Compare ledger balances with individual postings. Find and correct a posting made to the wrong account.'],
 ['Controlling and cost allocation','Allocate a shared factory expense across cost centres. Compare the resulting actual costs and explain the allocation basis.']],
 PP:[
 ['Production master data','Read the bill of materials and routing for a small motor. Identify the work centres, operations and component quantities.'],
 ['Requirements planning','Compare demand with available stock, review shortages and turn a planned order into a production order.'],
 ['Order execution','Release the order and trace component reservations and goods issues against the planned consumption.'],
 ['Confirmation and receipt','Record yield and scrap, receive finished motors into stock and reconcile actual quantities with the order.']],
 QM:[
 ['Inspection planning','Define the characteristics, tolerances and sampling approach for an incoming batch of components.'],
 ['Inspection lots','Trace how a receipt creates an inspection lot. Review the stock status and identify the sample to inspect.'],
 ['Results and defects','Record measured values, compare them with the tolerance limits and document a dimensional defect.'],
 ['Usage decision','Decide how to handle the batch, verify the stock posting and describe the follow-up quality notification.']],
 EWM:[
 ['Warehouse structure','Locate a product by warehouse number, storage type and bin. Identify the pallet and handling unit on an inbound delivery.'],
 ['Inbound processing','Review unloading and goods receipt. Check the quantity and handling-unit details before putaway.'],
 ['Warehouse tasks','Create a putaway task, review the destination bin and confirm the physical move.'],
 ['Outbound picking','Prepare a picking task against an outbound request, confirm the picked stock and verify the remaining bin balance.']],
 VMS:[
 ['Vehicle ordering','Identify the model, options and dealer requirements. Review the requested configuration before procurement.'],
 ['Vehicle identification','Match the vehicle identification number with the correct vehicle record. Check the current business status.'],
 ['Actions and allocation','Review permitted actions and assign an available vehicle to a dealer request. Investigate a conflicting allocation.'],
 ['Delivery tracking','Follow the vehicle through dispatch and handover. Reconcile the final status with the sales and delivery documents.']],
 DBM:[
 ['Service appointment','Register a customer request, confirm the vehicle details and record the reported concern for the workshop.'],
 ['Inspection and estimate','Document inspection findings and prepare a repair estimate covering replacement parts and labour.'],
 ['Workshop execution','Follow a workshop order through parts issue and labour confirmation. Compare actual work with the approved estimate.'],
 ['Billing and handover','Prepare the service invoice, verify charges against the workshop order and record the handover.']]
}
