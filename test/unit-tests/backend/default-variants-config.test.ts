import { expect } from 'chai';
import { ConfigurationReader } from '@cmt/config';

/**
 * `cmake.defaultVariants` is documented to override the default set of variants (#3351). VS Code deep-merges
 * object settings with their default value, so reading the setting directly returned the built-in build types
 * plus the user's choices. `ConfigurationReader.loadConfig` must use the most specific value the user set instead.
 */
suite('[config] cmake.defaultVariants', () => {
    const builtInVariants = {
        buildType: {
            default: 'debug',
            description: 'The build type.',
            choices: {
                debug: { short: 'Debug', buildType: 'Debug' },
                release: { short: 'Release', buildType: 'Release' }
            }
        }
    };
    const userVariants = {
        buildType: {
            default: 'beepbeep',
            choices: {
                beepbeep: { short: 'Beep Beep', buildType: 'Beep' }
            }
        }
    };
    // What `vscode.workspace.getConfiguration('cmake').defaultVariants` returns when the user sets `userVariants`.
    const mergedVariants = {
        buildType: {
            default: 'beepbeep',
            description: 'The build type.',
            choices: {
                ...builtInVariants.buildType.choices,
                ...userVariants.buildType.choices
            }
        }
    };

    interface InspectedValues {
        defaultValue?: object;
        globalValue?: object;
        workspaceValue?: object;
        workspaceFolderValue?: object;
    }

    function loadDefaultVariants(effectiveValue: object, inspected: InspectedValues) {
        const configuration = {
            defaultVariants: effectiveValue,
            inspect: (section: string) => section === 'defaultVariants' ? { key: 'cmake.defaultVariants', ...inspected } : undefined
        };
        return ConfigurationReader.loadConfig(undefined, configuration as any).defaultVariants;
    }

    test('a user-defined value replaces the built-in variants instead of being merged with them', () => {
        const variants = loadDefaultVariants(mergedVariants, { defaultValue: builtInVariants, globalValue: userVariants });
        expect(variants).to.deep.equal(userVariants);
    });

    test('the most specific scope wins', () => {
        const folderVariants = { linkage: { default: 'static', choices: { static: { short: 'Static', linkage: 'static' } } } };
        expect(loadDefaultVariants({}, {
            defaultValue: builtInVariants,
            globalValue: builtInVariants,
            workspaceValue: userVariants,
            workspaceFolderValue: folderVariants
        })).to.deep.equal(folderVariants);
        expect(loadDefaultVariants({}, {
            defaultValue: builtInVariants,
            globalValue: builtInVariants,
            workspaceValue: userVariants
        })).to.deep.equal(userVariants);
    });

    test('the built-in variants are used when the setting is not set', () => {
        const variants = loadDefaultVariants(builtInVariants, { defaultValue: builtInVariants });
        expect(variants).to.deep.equal(builtInVariants);
    });
});
