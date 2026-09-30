// The subscription application has been retired in favour of pay-per-consult enquiries.
module.exports = function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  return res.status(410).json({
    error: 'This application form has been retired. Please use the shared Appointments & Enquiries form.',
    url: 'https://starmednamibia.com/?enquiry=uluntu#contact',
  });
};
