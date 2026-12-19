import type nb from './nb-NO'
export default {
  'en-GB': {
    /**
     * General
     */
    Field: {
      removeUnavailableChoices: 'Remove unavailable choices',
      errorSummaryTitle: 'Please correct the following errors',
      stateSummary: 'Summary:',
      errorSummary: 'Please correct the following errors:',
      errorRequired: 'This field is required.',
      errorPattern: 'You must enter a valid value.',
      optionalLabelSuffix: '(optional)',
    },
    SubmitButton: {
      text: 'Send',
      sendText: 'Send',
    },
    SubmitIndicator: {
      label: 'Please wait',
    },
    Isolation: {
      commitButtonText: 'Add',
      preventUncommittedChangesText:
        'You must either add or discard the changes.',
    },
    Step: {
      summaryTitle: 'Summary',
      stepHasError: 'The form contains errors.',
    },
    WizardEditButton: {
      text: 'Edit',
    },
    WizardPreviousButton: {
      text: 'Back',
    },
    WizardNextButton: {
      text: 'Next',
    },
    RemoveButton: {
      text: 'Remove',
      confirmRemoveText: 'Are you sure you want to delete this?',
    },
    InfoOverlaySuccess: {
      title: 'Thank you',
      description: 'We have received your information.',
      buttonText: 'Back to homepage',
    },
    InfoOverlayError: {
      title: 'Sorry, something went wrong',
      description: 'Please try again or contact us.',
      cancelButton: 'Back',
      retryButton: 'Try again',
      retryingText: 'Retrying...',
    },
    SectionViewContainer: {
      editButton: 'Edit',
    },
    SectionEditContainer: {
      doneButton: 'Done',
      cancelButton: 'Cancel',
      preventUncommittedChangesText:
        'You must finish editing before continuing.',
      errorInSection: 'You must correct the errors above.',
      confirmCancelText: 'Are you sure you want to discard your changes?',
    },
    IterateViewContainer: {
      removeButton: 'Remove',
      editButton: 'Edit',
    },
    IterateEditContainer: {
      removeButton: 'Remove',
      doneButton: 'Done',
      cancelButton: 'Cancel',
      resetButton: 'Reset',
      errorInContainer: 'You must correct the errors above.',
      confirmResetText: 'Are you sure you want to clear the changes?',
    },
    IteratePushContainer: {
      createButton: 'Add',
      itemsLimitReached: 'You have reached the limit of: {limit}',
    },
    IterateArray: {
      errorMinItems: 'You must add at least {minItems} items.',
      errorMaxItems: 'You cannot add more than {maxItems} items.',
    },

    /**
     * Base fields
     */
    StringField: {
      errorMinLength: 'Cannot be shorter than {minLength} characters.',
      errorMaxLength: 'Cannot be longer than {maxLength} characters.',
    },
    NumberField: {
      errorMinimum: 'Must be at least {minimum}.',
      errorMaximum: 'Must be max {maximum}.',
      errorExclusiveMinimum: 'Must be larger than {exclusiveMinimum}.',
      errorExclusiveMaximum: 'Must be less than {exclusiveMaximum}.',
      errorMultipleOf: 'Must be divisible by {multipleOf}.',
      errorInteger: 'Must be a whole number (no decimals).',
      errorInvalidNumber: 'Must be a valid number.',
    },
    BooleanField: {
      yes: 'Yes',
      no: 'No',
    },
    ToggleField: {
      yes: 'Yes',
      no: 'No',
    },
    MultiSelectionField: {
      placeholder: 'Select one or more',
      removeUnavailableChoicesHint:
        'Open this field and choose “{action}”.',
      selectAll: 'Select all',
      searchPlaceholder: 'Search...',
      searchLabel: 'Search',
      noOptions: 'No options',
      continueTyping: 'Keep typing',
      checkingCustomItem: 'Checking',
      skipToActions: 'Skip options and go to actions',
      confirmButton: 'Confirm ({count} selected)',
      cancelButton: 'Cancel',
      selectionCount: '{count} of {total} selected',
      clearAll: 'Clear all',
      errorMinItems: 'You must select at least {minItems} items.',
      errorMaxItems: 'You cannot select more than {maxItems} items.',
    },

    /**
     * Feature fields
     */
    Address: {
      label: 'Address',
    },
    PostalAddress: {
      label: 'Postal address',
      errorRequired: 'You must enter a postal address.',
      errorPattern: 'You must enter a valid postal address.',
    },
    StreetAddress: {
      label: 'Street address',
      errorRequired: 'You must enter a street address.',
      errorPattern: 'You must enter a valid street address.',
      suggestionPlaceholder: 'Enter an address',
    },
    Date: {
      label: 'Date',
      errorRequired: 'You must enter a date.',
      errorRequiredRange: 'You must enter a date range.',
      errorMinDate: 'Chosen date cannot be before {date}.',
      errorMaxDate: 'Chosen date cannot be after {date}.',
      errorStartDateMinDate: 'Start date cannot be before {date}.',
      errorStartDateMaxDate: 'Start date cannot be after {date}.',
      errorEndDateMinDate: 'End date cannot be before {date}.',
      errorEndDateMaxDate: 'End date cannot be after {date}.',
      errorInvalidDate: 'Invalid date.',
      errorInvalidStartDate: 'Invalid start date.',
      errorInvalidEndDate: 'Invalid end date.',
    },
    Expiry: {
      label: 'Expiry date',
      errorMonth: '{month} is not a valid month.',
      errorYear: '{year} is not a valid year.',
      errorRequired: 'You must enter an expiry date.',
    },
    Time: {
      label: 'Time',
      hoursPlaceholder: 'h',
      minutesPlaceholder: 'm',
      secondsPlaceholder: 's',
      hours: 'Hours',
      minutes: 'Minutes',
      seconds: 'Seconds',
      errorInvalidTime: 'Invalid time.',
      errorRequired: 'You must enter a time.',
    },
    Email: {
      label: 'Email address',
      errorRequired: 'You must enter an email address.',
      errorPattern: 'You must enter a valid email address.',
    },
    Name: {
      label: 'Name',
    },
    FirstName: {
      label: 'Given name',
      errorRequired: 'You must enter a given name (first name).',
      errorPattern:
        'Enter your first name using letters. You can put one apostrophe, hyphen or space between two letters.',
    },
    LastName: {
      label: 'Surname',
      errorRequired: 'You must enter a surname (last name).',
      errorPattern:
        'Enter your surname using letters. You can put one apostrophe, hyphen or space between two letters.',
    },
    CompanyName: {
      label: 'Company name',
      errorRequired: 'You must enter a company name.',
    },
    NationalIdentityNumber: {
      label: 'National identity number (11 digits)',
      errorRequired: 'You must enter a national identity number.',
      errorFnr: 'Invalid national identity number.',
      errorFnrLength:
        'You must enter a valid national identity number with 11 digits.',
      errorDnr: 'Invalid D number.',
      errorDnrLength: 'You must enter a valid D number with 11 digits.',
      errorMinimumAgeValidator: 'Must be at least {age} years of age.',
      errorMinimumAgeValidatorLength:
        'You must enter a valid date of birth with 7 digits (including century).',
    },
    OrganizationNumber: {
      label: 'Organisation number',
      errorRequired: 'You must enter an organisation number.',
      errorOrgNo: 'Invalid organisation number.',
      errorOrgNoLength:
        'You must enter a valid organisation number with 9 digits.',
    },
    BankAccountNumber: {
      label: 'Bank account',
      labelSwedishBban: 'Swedish account number',
      labelSwedishBankgiro: 'Bankgiro',
      labelSwedishPlusgiro: 'Plusgiro',
      labelIban: 'IBAN',
      errorRequired: 'You must enter an account number.',
      errorBankAccountNumber: 'Invalid account number.',
      errorBankAccountNumberLength:
        'You must enter a valid account number with 11 digits.',
    },
    DateOfBirth: {
      label: 'Date of birth',
      dayLabel: 'Day',
      monthLabel: 'Month',
      yearLabel: 'Year',
      dayPlaceholder: 'dd',
      monthPlaceholder: 'month',
      yearPlaceholder: 'yyyy',
      errorRequired: 'You must enter a date of birth.',
      errorDateOfBirth: 'Invalid date of birth.',
      errorDateOfBirthFuture:
        'Invalid date of birth. Enter today’s date or earlier.',
    },
    PhoneNumber: {
      numberLabel: 'Mobile number',
      countryCodeLabel: 'Country code',
      errorRequired:
        'Mobile number must be filled in. If you don’t have a mobile number, you can enter another phone number.',
      warningRequired:
        'You have not entered a mobile number. You can still use this number if it is correct.',
      errorLengthNorwegianPhoneNumbers:
        'The phone number is too long. Norwegian phone numbers are 8 digits.',
    },
    PostalCodeAndCity: {
      label: 'Postcode and city', // Use British English
      invalidCode: 'Invalid postal code.',
    },
    PostalCode: {
      label: 'Postcode',
      errorRequired: 'You must enter a postcode.',
      errorPattern: 'You must enter a valid postcode (4 digits).',
      errorInvalidCode:
        'You must enter a valid postcode. 0000 is not allowed.',
    },
    City: {
      label: 'City',
      errorRequired: 'You must enter a city name.',
      errorPattern:
        'You must enter a valid city name. Only letters, hyphens and spaces are allowed.',
    },
    SelectCountry: {
      label: 'Country',
      placeholder: 'Select country',
      errorRequired: 'You must select a country from the list.',
    },
    SelectCurrency: {
      label: 'Currency',
      placeholder: 'Select currency',
      errorRequired: 'You must select a currency from the list.',
    },
    Password: {
      label: 'Password',
      errorRequired: 'You must enter a password.',
      ariaLabelShow: 'Show password',
      ariaLabelHide: 'Hide password',
    },
    Upload: {
      errorRequired: 'You must upload a file.',
      errorInvalidFiles: 'Remove all files with errors.',
      errorUploadFailed: 'The file could not be uploaded.',
    },
    InstallmentDay: {
      label: 'Instalment day',
      errorRequired: 'You must select an instalment day.',
      lastDayLabel: 'Last day of the month',
      dayDisplay: '{day} day of the month',
      placeholder: 'Select day',
    },
  } satisfies (typeof nb)['nb-NO'],
}
