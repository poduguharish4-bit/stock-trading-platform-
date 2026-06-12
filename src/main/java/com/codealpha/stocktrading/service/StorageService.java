package com.codealpha.stocktrading.service;

import com.codealpha.stocktrading.model.User;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.stereotype.Service;

import java.io.File;
import java.io.IOException;

@Service
public class StorageService {
    private static final String DATA_DIR = "data";
    private static final String FILE_PATH = DATA_DIR + "/portfolio.json";
    private final ObjectMapper objectMapper = new ObjectMapper();

    public synchronized void saveUser(User user) {
        try {
            File dir = new File(DATA_DIR);
            if (!dir.exists()) {
                dir.mkdirs();
            }
            objectMapper.writeValue(new File(FILE_PATH), user);
        } catch (IOException e) {
            System.err.println("Error saving user portfolio data: " + e.getMessage());
        }
    }

    public synchronized User loadUser() {
        File file = new File(FILE_PATH);
        if (file.exists()) {
            try {
                return objectMapper.readValue(file, User.class);
            } catch (IOException e) {
                System.err.println("Error loading user portfolio data, returning default user: " + e.getMessage());
            }
        }
        // Return default starting user
        User user = new User();
        saveUser(user);
        return user;
    }
}
