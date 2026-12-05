// tedious loads @azure/identity only to sign in with Microsoft Entra ID, which the extension does not offer.
// Replacing it keeps about 1 MB of Azure SDK out of the bundle.
class UnsupportedCredential {
  constructor() {
    throw new Error('Microsoft Entra ID sign-in is not supported');
  }
}

module.exports = {
  UsernamePasswordCredential: UnsupportedCredential,
  ManagedIdentityCredential: UnsupportedCredential,
  DefaultAzureCredential: UnsupportedCredential,
  ClientSecretCredential: UnsupportedCredential,
};
