import type { checkBotId } from 'botid/server';

export const humanClassification: Awaited<ReturnType<typeof checkBotId>> = {
    isHuman: true,
    isBot: false,
    isVerifiedBot: false,
    bypassed: false,
    verifiedBotName: undefined,
    verifiedBotCategory: undefined,
    classificationReason: undefined,
    classificationCategory: undefined,
};

export const botClassification: Awaited<ReturnType<typeof checkBotId>> = {
    ...humanClassification,
    isHuman: false,
    isBot: true,
};
