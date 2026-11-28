// ─── [ NEURAL DECK v4.6 $ AI::GENERATED ] ───
import React, { useState, useCallback, useMemo, useRef } from 'react';
import {
  View,
  TextInput,
  TouchableOpacity,
  Pressable,
  Text,
  StyleSheet,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { ShoppingItem } from '../types';
import { debounce } from '../utils/debounce';
import { useTranslation } from '../i18n/useTranslation';
import { useAppTheme } from '../theme/useTheme';
import { BarcodeScannerModal } from './BarcodeScannerModal';
import { lookupBarcode, BarcodeLookupResult } from '../utils/barcodeLookup';
import { FoodType } from '../types';
import Toast from 'react-native-toast-message';

export interface AddItemPrefill {
  foodType?: FoodType;
  icon?: string | null;
  category?: string | null;
  brand?: string | null;
  cleanName?: string | null;
}

interface Props {
  listId: string;
  recentBought: ShoppingItem[];
  onAddItem: (description: string, prefill?: AddItemPrefill) => void;
  onReAddItem: (itemId: string) => void;
  onSearchChange: (query: string) => void;
  onScanItem?: (result: BarcodeLookupResult) => void;
  preferCleanName?: boolean;
}

export function AddItemBar({
  listId,
  recentBought,
  onAddItem,
  onReAddItem,
  onSearchChange,
  onScanItem,
  preferCleanName = false,
}: Props) {
  const { t: tr } = useTranslation();
  const cyberpunkTheme = useAppTheme();
  const inputRef = useRef<React.ComponentRef<typeof TextInput>>(null);
  const [text, setText] = useState('');
  const [suggestions, setSuggestions] = useState<ShoppingItem[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [focused, setFocused] = useState(false);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [scannedPrefill, setScannedPrefill] = useState<AddItemPrefill | null>(null);

  const debouncedSuggest = useMemo(
    () =>
      debounce((query: string) => {
        if (query.length < 1) {
          setSuggestions([]);
          setShowSuggestions(false);
          return;
        }
        const lower = query.toLowerCase();
        const matches = recentBought
          .filter((item) => item.description.toLowerCase().includes(lower))
          .slice(0, 5);
        setSuggestions(matches);
        setShowSuggestions(matches.length > 0);
      }, 300),
    [recentBought]
  );

  const debouncedSearch = useMemo(
    () => debounce((q: string) => onSearchChange(q), 200),
    [onSearchChange]
  );

  const handleChange = useCallback(
    (value: string) => {
      setText(value);
      debouncedSuggest(value);
      debouncedSearch(value);
    },
    [debouncedSuggest, debouncedSearch]
  );

  const clearInput = useCallback(() => {
    setText('');
    setSuggestions([]);
    setShowSuggestions(false);
    setScannedPrefill(null);
    debouncedSuggest.cancel();
    debouncedSearch.cancel();
    onSearchChange('');
  }, [onSearchChange, debouncedSuggest, debouncedSearch]);

  const handleScanBarcode = useCallback(
    async (barcode: string) => {
      setScannerOpen(false);
      Toast.show({
        type: 'info',
        text1: tr('scanner.lookingUp'),
        position: 'bottom',
      });

      try {
        const result = preferCleanName
          ? await lookupBarcode(barcode, { preferCleanName: true })
          : await lookupBarcode(barcode);
        if (result.productName) {
          const itemText =
            result.brand && !result.productName.toLowerCase().startsWith(result.brand.toLowerCase())
              ? `${result.brand} ${result.productName}`
              : result.productName;
          handleChange(itemText);
          const prefill: AddItemPrefill = {
            foodType: result.foodType,
            icon: result.icon,
            category: result.category,
            brand: result.brand,
            cleanName: result.cleanName,
          };
          setScannedPrefill(prefill);
          onScanItem?.(result);
          Toast.show({
            type: 'success',
            text1: tr('scanner.found', { name: itemText }),
            position: 'bottom',
          });
        } else {
          handleChange(barcode);
          setScannedPrefill(null);
          Toast.show({
            type: 'info',
            text1: tr('scanner.notFound'),
            position: 'bottom',
          });
        }
      } catch {
        handleChange(barcode);
        setScannedPrefill(null);
        Toast.show({
          type: 'error',
          text1: tr('scanner.error'),
          position: 'bottom',
        });
      }
    },
    [handleChange, tr, preferCleanName, onScanItem]
  );

  const handleSubmit = () => {
    const trimmed = text.trim();
    if (!trimmed) return;
    if (scannedPrefill) {
      onAddItem(trimmed, scannedPrefill);
    } else {
      onAddItem(trimmed);
    }
    setScannedPrefill(null);
    clearInput();
  };

  const handleSelectSuggestion = (item: ShoppingItem) => {
    onReAddItem(item.id);
    clearInput();
  };

  const showFilterBadge = text.length > 0;

  return (
    <View style={styles.container}>
      <Pressable
        style={[styles.inputRow, focused && styles.inputRowFocused]}
        onPress={() => inputRef.current?.focus()}
      >
        <MaterialCommunityIcons
          name="magnify"
          size={20}
          color={focused ? cyberpunkTheme.colors.primary : cyberpunkTheme.colors.textSecondary}
        />
        <TextInput
          ref={inputRef}
          style={[styles.input, { color: cyberpunkTheme.colors.textPrimary }]}
          placeholder={tr('general.addItemPlaceholder')}
          placeholderTextColor={cyberpunkTheme.colors.textSecondary}
          value={text}
          onChangeText={handleChange}
          onSubmitEditing={handleSubmit}
          returnKeyType="done"
          autoComplete="off"
          autoCorrect={false}
          onFocus={() => setFocused(true)}
          onBlur={() => {
            setFocused(false);
            setTimeout(() => setShowSuggestions(false), 200);
          }}
        />
        {showFilterBadge ? (
          <TouchableOpacity
            testID="clear-input-button"
            accessibilityLabel="Clear input"
            accessibilityRole="button"
            onPress={clearInput}
            style={styles.clearButton}
          >
            <MaterialCommunityIcons name="close-circle" size={20} color={cyberpunkTheme.colors.textSecondary} />
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            testID="barcode-scan-button"
            accessibilityLabel="Scan barcode"
            accessibilityRole="button"
            onPress={() => setScannerOpen(true)}
            style={styles.scanButton}
          >
            <MaterialCommunityIcons name="barcode-scan" size={20} color={cyberpunkTheme.colors.primary} />
          </TouchableOpacity>
        )}
        <TouchableOpacity onPress={handleSubmit} style={styles.addButton}>
          <MaterialCommunityIcons name="plus" size={22} color="#0a0a0a" />
        </TouchableOpacity>
      </Pressable>

      {/* Auto-suggest dropdown */}
      {showSuggestions && suggestions.length > 0 && (
        <View style={[styles.suggestionsContainer, { backgroundColor: cyberpunkTheme.colors.surface, borderColor: cyberpunkTheme.colors.border }]}>
          <Text style={[styles.recentLabel, { color: cyberpunkTheme.colors.textSecondary }]}>{tr('list.recentlyBought')}</Text>
          {suggestions.map((item) => (
            <TouchableOpacity
              key={item.id}
              style={[styles.suggestionRow, { backgroundColor: cyberpunkTheme.colors.surface, borderBottomColor: cyberpunkTheme.colors.border }]}
              onPress={() => handleSelectSuggestion(item)}
            >
              <MaterialCommunityIcons
                name={item.icon as any}
                size={20}
                color={cyberpunkTheme.colors.primary}
              />
              <Text style={[styles.suggestionText, { color: cyberpunkTheme.colors.textPrimary }]}>{item.description}</Text>
              {item.qualifier ? (
                <Text style={[styles.suggestionQualifier, { color: cyberpunkTheme.colors.textSecondary }]}>{item.qualifier}</Text>
              ) : null}
            </TouchableOpacity>
          ))}
        </View>
      )}

      {/* Barcode / QR Scanner Modal */}
      <BarcodeScannerModal
        visible={scannerOpen}
        onClose={() => setScannerOpen(false)}
        onScan={handleScanBarcode}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    zIndex: 10,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 8,
    paddingHorizontal: 8,
    gap: 6,
  },
  inputRowFocused: {
    shadowOpacity: 0.2,
    shadowRadius: 2,
  },
  input: {
    flex: 1,
    fontFamily: 'monospace',
    fontSize: 15,
    paddingVertical: 10,
    minWidth: 0,
  },
  clearButton: {
    padding: 2,
  },
  scanButton: {
    padding: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addButton: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  suggestionsContainer: {
    borderWidth: 1,
    borderTopWidth: 0,
    borderBottomLeftRadius: 8,
    borderBottomRightRadius: 8,
    overflow: 'hidden',
  },
  recentLabel: {
    fontFamily: 'monospace',
    fontSize: 10,
    paddingHorizontal: 16,
    paddingTop: 6,
    paddingBottom: 2,
    fontWeight: 'bold',
  },
  suggestionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  suggestionText: {
    fontFamily: 'monospace',
    fontSize: 14,
    flex: 1,
  },
  suggestionQualifier: {
    fontFamily: 'monospace',
    fontSize: 12,
    fontWeight: 'bold',
  },
});
