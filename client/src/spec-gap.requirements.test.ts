describe('spec-gap client', () => {
    it('signale l’absence de prise en charge claire de trois langues jouables', () => {
        // ceci matérialise un écart du cahier des charges
        throw new Error('écart cahier des charges: le client ne prouve pas encore une internationalisation à trois langues.');
    });

    it('signale l’absence de raccourcis clavier vérifiables pour groupes ou sorts', () => {
        // ceci garde l’écart visible dans la suite standard
        throw new Error('écart cahier des charges: les raccourcis clavier pour groupes ou sorts ne sont pas couverts comme fonctionnalité stable.');
    });
});
