export default {
  'nb-NO': {
    /**
     * General
     */
    Field: {
      removeUnavailableChoices: 'Fjern utilgjengelige valg',
      errorSummaryTitle: 'Feil som må rettes',
      stateSummary: 'Oppsummering:',
      errorSummary: 'Feil som må rettes:',
      errorRequired: 'Dette feltet må fylles ut.',
      errorPattern: 'Du må skrive inn en gyldig verdi.',
      optionalLabelSuffix: '(valgfritt)',
    },
    SubmitButton: {
      text: 'Send',
      sendText: 'Send inn',
    },
    SubmitIndicator: {
      label: 'Vennligst vent',
    },
    Isolation: {
      commitButtonText: 'Legg til',
      preventUncommittedChangesText:
        'Du må enten legge til eller forkaste endringene.',
    },
    Step: {
      summaryTitle: 'Oppsummering',
      stepHasError: 'Skjemaet inneholder feil.',
    },
    WizardEditButton: {
      text: 'Endre',
    },
    WizardPreviousButton: {
      text: 'Tilbake',
    },
    WizardNextButton: {
      text: 'Neste',
    },
    RemoveButton: {
      text: 'Fjern',
      confirmRemoveText: 'Er du sikker på at du vil slette dette?',
    },
    InfoOverlaySuccess: {
      title: 'Takk skal du ha',
      description: 'Vi har mottatt din informasjon.',
      buttonText: 'Tilbake til forsiden',
    },
    InfoOverlayError: {
      title: 'Beklager, noe gikk galt',
      description:
        'Prøv igjen eller ta kontakt med oss om feilen vedvarer.',
      cancelButton: 'Tilbake',
      retryButton: 'Prøv igjen',
      retryingText: 'Prøver på nytt...',
    },
    SectionViewContainer: {
      editButton: 'Endre',
    },
    SectionEditContainer: {
      doneButton: 'Ferdig',
      cancelButton: 'Avbryt',
      preventUncommittedChangesText:
        'Du må fullføre redigeringen før du kan fortsette.',
      errorInSection: 'Du må rette feilene over.',
      confirmCancelText: 'Er du sikker på at du vil forkaste endringene?',
    },
    IterateViewContainer: {
      removeButton: 'Fjern',
      editButton: 'Endre',
    },
    IterateEditContainer: {
      removeButton: 'Fjern',
      doneButton: 'Ferdig',
      cancelButton: 'Avbryt',
      resetButton: 'Tilbakestill',
      errorInContainer: 'Du må rette feilene over.',
      confirmResetText:
        'Er du sikker på at du vil tilbakestille endringene?',
    },
    IteratePushContainer: {
      createButton: 'Legg til',
      itemsLimitReached: 'Du har nådd grensen på: {limit}',
    },
    IterateArray: {
      errorMinItems: 'Du må legge til minst {minItems}.',
      errorMaxItems: 'Du kan ikke legge til flere enn {maxItems}.',
    },

    /**
     * Base fields
     */
    StringField: {
      errorMinLength: 'Kan ikke være kortere enn {minLength} tegn.',
      errorMaxLength: 'Kan ikke være lengre enn {maxLength} tegn.',
    },
    NumberField: {
      errorMinimum: 'Må være minst {minimum}.',
      errorMaximum: 'Må være maks. {maximum}.',
      errorExclusiveMinimum: 'Må være større enn {exclusiveMinimum}.',
      errorExclusiveMaximum: 'Må være mindre enn {exclusiveMaximum}.',
      errorMultipleOf: 'Må kunne deles på {multipleOf}.',
      errorInteger: 'Må være et helt tall (uten desimaler).',
      errorInvalidNumber: 'Må være et gyldig tall.',
    },
    BooleanField: {
      yes: 'Ja',
      no: 'Nei',
    },
    ToggleField: {
      yes: 'Ja',
      no: 'Nei',
    },
    MultiSelectionField: {
      placeholder: 'Velg en eller flere',
      removeUnavailableChoicesHint: 'Åpne feltet og velg «{action}».',
      selectAll: 'Velg alle',
      searchPlaceholder: 'Søk...',
      searchLabel: 'Søk',
      noOptions: 'Ingen alternativer',
      continueTyping: 'Fortsett å skrive',
      checkingCustomItem: 'Sjekker',
      skipToActions: 'Hopp over alternativer og gå til handlinger',
      confirmButton: 'Bekreft ({count} valgt)',
      cancelButton: 'Avbryt',
      selectionCount: '{count} av {total} valgt',
      clearAll: 'Fjern alle',
      errorMinItems: 'Du må velge minst {minItems}.',
      errorMaxItems: 'Du kan ikke velge mer enn {maxItems}.',
    },

    /**
     * Feature fields
     */
    Address: {
      label: 'Adresse',
    },
    PostalAddress: {
      label: 'Postadresse',
      errorRequired: 'Du må fylle inn en postadresse.',
      errorPattern: 'Du må skrive inn en gyldig postadresse.',
    },
    StreetAddress: {
      label: 'Gateadresse',
      errorRequired: 'Du må fylle inn en gateadresse.',
      errorPattern: 'Du må skrive inn en gyldig gateadresse.',
      suggestionPlaceholder: 'Skriv inn adressen',
    },
    Date: {
      label: 'Dato',
      errorRequired: 'Du må fylle inn en dato.',
      errorRequiredRange: 'Du må fylle inn en datoperiode.',
      errorMinDate: 'Valgt dato kan ikke være før {date}.',
      errorMaxDate: 'Valgt dato kan ikke være etter {date}.',
      errorStartDateMinDate: 'Startdato kan ikke være før {date}.',
      errorStartDateMaxDate: 'Startdato kan ikke være etter {date}.',
      errorEndDateMinDate: 'Sluttdato kan ikke være før {date}.',
      errorEndDateMaxDate: 'Sluttdato kan ikke være etter {date}.',
      errorInvalidDate: 'Ugyldig dato.',
      errorInvalidStartDate: 'Ugyldig startdato.',
      errorInvalidEndDate: 'Ugyldig sluttdato.',
    },
    Expiry: {
      label: 'Utløpsdato',
      errorMonth: '{month} er ikke en gyldig måned.',
      errorYear: '{year} er ikke et gyldig år.',
      errorRequired: 'Du må fylle inn en utløpsdato.',
    },
    Time: {
      label: 'Tidspunkt',
      hoursPlaceholder: 't',
      minutesPlaceholder: 'm',
      secondsPlaceholder: 's',
      hours: 'Timer',
      minutes: 'Minutter',
      seconds: 'Sekunder',
      errorInvalidTime: 'Ugyldig tidspunkt.',
      errorRequired: 'Du må fylle inn et tidspunkt.',
    },
    Email: {
      label: 'E-postadresse',
      errorRequired: 'Du må fylle inn en e-postadresse.',
      errorPattern: 'Du må skrive inn en gyldig e-postadresse.',
    },
    Name: {
      label: 'Navn',
    },
    FirstName: {
      label: 'Fornavn',
      errorRequired: 'Du må fylle inn fornavn.',
      errorPattern:
        'Skriv fornavnet med bokstaver. Mellom to bokstaver kan du bruke én apostrof, én bindestrek eller ett mellomrom.',
    },
    LastName: {
      label: 'Etternavn',
      errorRequired: 'Du må fylle inn etternavn.',
      errorPattern:
        'Skriv etternavnet med bokstaver. Mellom to bokstaver kan du bruke én apostrof, én bindestrek eller ett mellomrom.',
    },
    CompanyName: {
      label: 'Firmanavn',
      errorRequired: 'Du må fylle inn firmanavn.',
    },
    NationalIdentityNumber: {
      label: 'Fødselsnummer (11 siffer)',
      errorRequired: 'Du må fylle inn et fødselsnummer.',
      errorFnr: 'Ugyldig fødselsnummer.',
      errorFnrLength:
        'Du må skrive inn et gyldig fødselsnummer med 11 siffer.',
      errorDnr: 'Ugyldig d-nummer.',
      errorDnrLength: 'Du må skrive inn et gyldig d-nummer med 11 siffer.',
      errorMinimumAgeValidator: 'Må være minst {age} år.',
      errorMinimumAgeValidatorLength:
        'Du må skrive inn en gyldig fødselsdato med 7 siffer (inkludert århundre).',
    },
    OrganizationNumber: {
      label: 'Organisasjonsnummer',
      errorRequired: 'Du må fylle inn et organisasjonsnummer.',
      errorOrgNo: 'Ugyldig organisasjonsnummer.',
      errorOrgNoLength:
        'Du må skrive inn et gyldig organisasjonsnummer med 9 siffer.',
    },
    BankAccountNumber: {
      label: 'Bankkonto',
      labelSwedishBban: 'Svensk kontonummer',
      labelSwedishBankgiro: 'Bankgiro',
      labelSwedishPlusgiro: 'Plusgiro',
      labelIban: 'IBAN',
      errorRequired: 'Du må fylle inn et kontonummer.',
      errorBankAccountNumber: 'Ugyldig kontonummer.',
      errorBankAccountNumberLength:
        'Du må skrive inn et gyldig kontonummer med 11 siffer.',
    },
    DateOfBirth: {
      label: 'Fødselsdato',
      dayLabel: 'Dag',
      monthLabel: 'Måned',
      yearLabel: 'År',
      dayPlaceholder: 'dd',
      monthPlaceholder: 'måned',
      yearPlaceholder: 'åååå',
      errorRequired: 'Du må fylle inn en fødselsdato.',
      errorDateOfBirth: 'Ugyldig fødselsdato.',
      errorDateOfBirthFuture:
        'Ugyldig fødselsdato. Skriv inn dagens dato eller tidligere.',
    },
    PhoneNumber: {
      numberLabel: 'Mobilnummer',
      countryCodeLabel: 'Landskode',
      errorRequired:
        'Mobilnummer må fylles ut. Hvis du ikke har et mobilnummer, kan du oppgi et annet telefonnummer.',
      warningRequired:
        'Du har ikke skrevet inn et mobilnummer. Du kan likevel bruke dette nummeret hvis det er riktig.',
      errorLengthNorwegianPhoneNumbers:
        'Telefonnummeret er for langt. Norske telefonnumre har 8 siffer.',
    },
    PostalCodeAndCity: {
      label: 'Postnummer og sted',
      invalidCode: 'Ugyldig postnummer.',
    },
    PostalCode: {
      label: 'Postnr.',
      errorRequired: 'Du må fylle inn et postnummer.',
      errorPattern: 'Du må skrive inn et gyldig postnummer (fire siffer).',
      errorInvalidCode:
        'Du må skrive inn et gyldig postnummer. 0000 er ikke tillatt.',
    },
    City: {
      label: 'Sted',
      errorRequired: 'Du må fylle inn et stedsnavn.',
      errorPattern:
        'Du må skrive inn et gyldig stedsnavn. Kun bokstaver, bindestrek og mellomrom er tillatt.',
    },
    SelectCountry: {
      label: 'Land',
      placeholder: 'Velg et land',
      errorRequired: 'Du må velge et land fra listen.',
    },
    SelectCurrency: {
      label: 'Valuta',
      placeholder: 'Velg en valuta',
      errorRequired: 'Du må velge en valuta fra listen.',
    },
    Password: {
      label: 'Passord',
      errorRequired: 'Du må fylle inn et passord.',
      ariaLabelShow: 'Vis passord',
      ariaLabelHide: 'Skjul passord',
    },
    Upload: {
      errorRequired: 'Du må laste opp minst en fil.',
      errorInvalidFiles: 'Fjern alle filer som har feil.',
      errorUploadFailed: 'Filen kunne ikke lastes opp.',
    },
    InstallmentDay: {
      label: 'Avdragsdag',
      errorRequired: 'Du må velge en avdragsdag.',
      lastDayLabel: 'Siste dagen i måneden',
      dayDisplay: '{day} dagen i måneden',
      placeholder: 'Velg dag',
    },
  },
}
