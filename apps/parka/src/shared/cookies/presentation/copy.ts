export const copy = {
  banner: {
    title: 'We use cookies',
    description:
      'We use essential cookies to keep Parka secure and working. Optional cookies help us understand how Parka is used and personalize your experience.',
    dismissLabel: 'Dismiss cookie notice',
    customize: 'Manage preferences',
    policyLinkLabel: 'Read our Privacy Policy',
    reject: 'Reject optional',
    accept: 'Accept all',
  },

  preferences: {
    title: 'Cookie preferences',
    description: "You're in control. Choose which optional cookies we can use.",
    closeLabel: 'Close cookie preferences',
    alwaysActive: 'Always active',
    reject: 'Reject optional',
    save: 'Save preferences',
    accept: 'Accept all',
    categories: {
      necessary: {
        title: 'Essential',
        description: 'Required for core site functionality and security.',
      },
      performance: {
        title: 'Analytics',
        description: 'Helps us understand how you use Parka.',
      },
      functional: {
        title: 'Personalization',
        description: 'Remembers your preferences and tailors your experience.',
      },
      marketing: {
        title: 'Marketing',
        description: 'Used to show relevant content and measure campaigns.',
      },
    },
  },

  saved: {
    message: 'Preferences saved',
    dismissLabel: 'Dismiss',
  },

  reopenLabel: 'Cookie settings',
} as const;
